// Road to Fluency — app (vanilla JS, sin frameworks, todo guardado en el teléfono con localStorage).
import * as C from './core.js';

// ---------------- Estado ----------------
const KEY = 'rtf.v1';
const blank = () => ({ version: 1, userWords: {}, custom: [], days: {} });
const load = () => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } };
let S = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

let BANK = [], REPO_KNOWN = new Set(), BY_ID = {};
const TODAY = C.todayISO();
const ui = { tab: 'today', date: clampDate(TODAY), filter: 'all', q: '', phase: C.phaseFor(TODAY).id, review: null, revealed: false };

function clampDate(d) { return d < C.START ? C.START : d > C.END ? C.END : d; }
const day = (d) => (S.days[d] ||= { done: {}, note: '', fillers: '' });
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (d) => `${C.WEEKDAYS_ES[C.weekday(d)]} ${new Date(C.parse(d)).toLocaleDateString('es', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`;

// ---------------- Vocabulario ----------------
function knownSet() {
  const s = new Set(REPO_KNOWN);
  for (const w of BANK) if (S.userWords[w.id]?.preKnown) s.add(C.norm(w.term));
  return s;
}
function deliveredIds() {
  const s = new Set();
  for (const d of Object.values(S.days)) (d.words || []).forEach((id) => s.add(id));
  return s;
}
/** Palabras del día. Los días ya abiertos (hoy o antes) quedan "congelados" para no cambiar nunca. */
function dayWords(d) {
  const rec = S.days[d];
  if (rec?.words) return rec.words.map((id) => BY_ID[id]).filter(Boolean);
  const ws = C.wordsForDay(BANK, knownSet(), d);
  if (d <= TODAY && ws.length) {
    day(d).words = ws.map((w) => w.id);
    for (const w of ws) S.userWords[w.id] ||= { status: 'learning', box: 0, due: d, seen: d };
    save();
  }
  return ws;
}
const statusOf = (id) => S.userWords[id]?.status || 'new';
function setKnown(id, on) {
  if (on) {
    const u = (S.userWords[id] ||= {});
    u.status = 'known';
    u.preKnown = !deliveredIds().has(id); // si nunca se entregó, el plan la salta y trae otra
  } else {
    const u = S.userWords[id];
    if (!u || u.preKnown) delete S.userWords[id];
    else Object.assign(u, { status: 'learning', box: 0, due: TODAY });
  }
  save();
}
function dueCards() {
  return Object.entries(S.userWords)
    .filter(([, u]) => u.status === 'learning' && u.due <= TODAY)
    .map(([id]) => BY_ID[id]).filter(Boolean);
}
function grade(id, ok) {
  if (ui.practice) return; // práctica libre: no cambia el calendario de repaso
  const u = S.userWords[id];
  u.box = ok ? (u.box || 0) + 1 : 0;
  if (u.box >= C.SRS_INTERVALS.length) u.status = 'mastered';
  else u.due = C.addDays(TODAY, C.SRS_INTERVALS[u.box]);
  const t = day(TODAY);
  t.reviews = (t.reviews || 0) + 1;
  save();
}

// ---------------- Progreso ----------------
function dayProgress(d) {
  const tasks = C.tasksFor(d);
  const done = tasks.filter((t) => S.days[d]?.done?.[t.id]).length;
  return { done, total: tasks.length, full: done === tasks.length };
}
function streak() {
  let d = dayProgress(TODAY).full ? TODAY : C.addDays(TODAY, -1), n = 0;
  while (d >= C.START && dayProgress(d).full) { n++; d = C.addDays(d, -1); }
  return n;
}

// ---------------- Voz (pronunciación en inglés de EE. UU., gratis y offline en la mayoría de teléfonos) ----------------
let VOICE = null;
function pickVoice() {
  const vs = ('speechSynthesis' in window) ? speechSynthesis.getVoices() : [];
  const us = vs.filter((v) => v.lang.replace('_', '-').toLowerCase() === 'en-us');
  VOICE = us.find((v) => /samantha|google us|aaron|nicky|ava|allison/i.test(v.name)) || us[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
// Primero intenta el audio pregrabado (suena siempre en el celular, incluso con modo silencio);
// si no existe, usa la voz del navegador.
const PLAYER = new Audio();
PLAYER.preload = 'auto';
function say(text) {
  if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
  PLAYER.pause();
  PLAYER.src = `audio/${C.audioKey(text)}.mp3`;
  PLAYER.currentTime = 0;
  const p = PLAYER.play();
  if (p) p.catch((err) => { if (err?.name !== 'AbortError') sayTTS(text); });
  PLAYER.onerror = () => sayTTS(text);
}
let saidOnce = false;
function sayTTS(text) {
  if (!('speechSynthesis' in window)) return alert('Este navegador no tiene voz. Prueba abrir la app desde Safari (iPhone) o Chrome (Android).');
  const synth = window.speechSynthesis;
  // En iPhone, speak() debe ejecutarse directo en el toque; cancel() justo antes hace que a veces no suene.
  if (synth.speaking || synth.pending) synth.cancel();
  if (!VOICE) pickVoice();
  const u = new SpeechSynthesisUtterance(text.replace(/\(.*?\)/g, '').trim());
  u.lang = 'en-US'; u.rate = 0.9; u.volume = 1;
  if (VOICE) u.voice = VOICE;
  synth.resume();
  synth.speak(u);
  if (!saidOnce) {
    saidOnce = true;
    setTimeout(() => { if (!synth.speaking && !synth.pending) toast('¿No se oye? En iPhone, desactiva el modo silencio (botón lateral) y sube el volumen.'); }, 1500);
  }
}
function toast(msg) {
  const t = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg });
  document.body.appendChild(t); setTimeout(() => t.remove(), 4500);
}

// ---------------- Vistas ----------------
const wordCard = (w, { compact = false } = {}) => {
  const st = statusOf(w.id);
  const pill = { new: '<span class="pill muted">sin ver</span>', learning: '<span class="pill">aprendiendo</span>',
    mastered: '<span class="pill ok">dominada</span>', known: '<span class="pill ok">ya la sabía</span>' }[st];
  return `<div class="card word">
    <div class="term"><span>${h(w.term)}</span><button class="say" data-say="${h(w.term)}">🔊</button></div>
    <div class="es">${h(w.es)} ${compact ? pill : ''}</div>
    ${w.act && st !== 'known' ? `<div class="meta" style="color:var(--accent)">🔁 Para activar: ya la entiendes, pero no te sale sola. Úsala hoy en 2 oraciones en voz alta.</div>` : ''}
    ${w.en ? `<div class="en">🇺🇸 <i>${h(w.en)}</i> ${compact ? '' : `<button class="say" data-say="${h(w.en)}">🔊</button>`}</div>` : ''}
    ${compact ? '' : `${[w.ex, ...(w.more || [])].filter(Boolean).map((x) => `<div class="ex">${h(x)} <button class="say" data-say="${h(x)}">🔊</button></div>`).join('')}
    ${w.pron ? `<div class="meta">🗣️ ${h(w.pron)}</div>` : ''}
    ${w.tip ? `<div class="meta">💡 ${h(w.tip)}</div>` : ''}
    <div class="meta">${h(w.type || '')} · ${pill}</div>
    ${st !== 'known' ? `<label class="small">✍️ Tu turno: escribe una oración tuya con «${h(w.term)}» (sobre tu trabajo, tu vida o el viaje)</label>
    <textarea class="mine" data-mine="${w.id}" placeholder="Tu oración en inglés…">${h(S.userWords[w.id]?.mine)}</textarea>` : ''}`}
    <div class="row"><button class="btn" data-known="${w.id}" data-on="${st === 'known' ? 0 : 1}">${st === 'known' ? 'Desmarcar "ya la sabía"' : 'Ya la sabía'}</button></div>
  </div>`;
};

function viewToday() {
  const d = ui.date, ph = C.phaseFor(d), tasks = C.tasksFor(d), rec = S.days[d] || {}, prog = dayProgress(d);
  const words = dayWords(d);
  const isToday = d === TODAY, future = d > TODAY;
  let html = `
  <div class="daynav">
    <button class="iconbtn" data-go="-1" ${d <= C.START ? 'disabled' : ''}>‹</button>
    <div class="grow"><h1>${isToday ? 'Hoy · ' : ''}${fmtDate(d)}</h1>
      <div class="sub">Día ${C.dayNumber(d)} de ${C.totalDays()} · Fase ${ph.id}: ${h(ph.name)}</div></div>
    <button class="iconbtn" data-go="1" ${d >= C.END ? 'disabled' : ''}>›</button>
  </div>
  ${!isToday ? `<div class="row"><button class="btn" data-go="today">Volver a hoy</button></div>` : ''}
  <div class="card" style="margin-top:12px"><div class="sub">🎯 ${h(ph.goal)}</div>
    <div class="progressbar" style="margin-top:10px"><div style="width:${(prog.done / prog.total) * 100}%"></div></div>
    <div class="sub" style="margin-top:4px">${prog.done}/${prog.total} tareas${prog.full ? ' · ¡Día cumplido! 🎉' : ''}</div></div>

  <h2>Tareas</h2>
  ${tasks.map((t) => `<label class="card task ${rec.done?.[t.id] ? 'done' : ''}">
      <input type="checkbox" data-task="${t.id}" ${rec.done?.[t.id] ? 'checked' : ''}>
      <div><div class="label">${h(t.label)} <span class="sub">· ${t.minutes} min</span></div><div class="detail">${h(t.detail)}</div></div>
    </label>`).join('')}
  ${tasks.some((t) => t.id === 'speak') ? `<div class="card"><label class="small">Muletillas contadas en tu grabación de hoy (opcional)</label>
    <input type="number" min="0" inputmode="numeric" data-field="fillers" value="${h(rec.fillers)}" placeholder="ej. 12"></div>` : ''}`;

  const g = C.grammarFor(d);
  html += `<h2>Gramática de la semana</h2><div class="card word">
    <div class="term"><span>${h(g.title)}</span></div>
    <div class="es" style="margin-top:6px">${h(g.rule)}</div>
    ${g.ex.map((x) => `<div class="ex">${h(x)} <button class="say" data-say="${h(x)}">🔊</button></div>`).join('')}
    <div class="meta">🏋️ ${h(g.drill)}</div>${viewGrammarQuiz(d)}</div>`;

  if (C.isWordDay(d)) {
    html += `<h2>Palabras del día ${future ? '(vista previa)' : ''}</h2>`;
    html += words.length ? words.map((w) => wordCard(w)).join('') + `<div class="row"><button class="btn" data-copymine="${d}">📋 Copiar mis oraciones para que Claude las corrija</button></div>`
      : `<div class="card empty">Se terminó el banco de vocabulario. Agrega el próximo lote a <b>data/words.json</b> (ver README).</div>`;
  } else {
    html += `<h2>Domingo de repaso</h2><div class="card sub">Sin palabras nuevas: repasa la semana, escribe y escucha.</div>`;
  }

  if (isToday) html += viewReview();
  html += `<h2>Notas del día</h2><textarea data-field="note" placeholder="¿Qué te costó? ¿Qué frase te salió natural?">${h(rec.note)}</textarea>`;
  return html;
}

function viewGrammarQuiz(d) {
  const list = C.grammarQuiz(d);
  if (!list.length) return '<div class="meta">Los ejercicios de este tema llegan con el próximo lote.</div>';
  const q = ui.gq && ui.gq.d === d ? ui.gq : null;
  const best = S.days[d]?.grammarScore;
  if (!q) return `<div class="row"><button class="btn primary" data-gstart>Practicar (${list.length} ejercicios)</button>
    ${best != null ? `<span class="sub" style="align-self:center">Último: ${best}/${list.length}</span>` : ''}</div>`;
  if (q.i >= q.items.length) return `<div class="flash"><div class="term">${q.score}/${q.items.length}</div>
    <div class="sub">${q.score === q.items.length ? '¡Perfecto! 🎉' : 'Repítelo hasta sacar todo bien.'}</div>
    <div class="row" style="justify-content:center"><button class="btn" data-gstart>Otra vez</button><button class="btn" data-gclose>Cerrar</button></div></div>`;
  const it = q.items[q.i];
  return `<div style="margin-top:12px"><div class="sub">Ejercicio ${q.i + 1} de ${q.items.length} · ${q.score} bien</div>
    <div style="font-size:18px;font-weight:600;margin:6px 0">${h(it.s)}</div>
    ${it.opts.map((o) => `<button class="btn opt ${q.picked ? (o === it.ok ? 'right' : o === q.picked ? 'wrong' : '') : ''}" data-gpick="${h(o)}">${h(o)}</button>`).join('')}
    ${q.picked ? `<div class="meta" style="margin-top:8px">${q.picked === it.ok ? '✅' : '❌'} ${h(it.why)}</div>
      <div class="row"><button class="btn primary" data-gnext>${q.i + 1 < q.items.length ? 'Siguiente' : 'Ver resultado'}</button>
      <button class="say" data-say="${h(it.s.replace('___', it.ok))}">🔊</button></div>` : ''}</div>`;
}

function viewReview() {
  if (!ui.review) ui.review = dueCards().map((w) => w.id);
  const q = ui.review;
  if (!q.length) {
    ui.practice = false;
    const n = S.days[TODAY]?.reviews || 0;
    const seen = Object.values(S.userWords).filter((u) => u.status === 'learning' || u.status === 'mastered').length;
    return `<h2>Repaso</h2><div class="card empty">${n ? `✅ Repaso de hoy terminado (${n} tarjetas).` : 'No hay tarjetas pendientes hoy.'}
      ${seen ? `<div class="row" style="justify-content:center"><button class="btn primary" data-practice>Practicar mis ${seen} expresiones</button></div>
      <div class="sub" style="margin-top:6px">Práctica libre: no cambia tu calendario de repaso.</div>` : ''}</div>`;
  }
  const w = BY_ID[q[0]];
  return `<h2>${ui.practice ? 'Práctica libre' : 'Repaso'} · ${q.length} pendientes</h2>
  <div class="card flash">
    <div class="term">${h(w.term)} <button class="say" data-say="${h(w.term)}">🔊</button></div>
    ${ui.revealed ? `<div>${h(w.es)}</div>${w.en ? `<div class="en">🇺🇸 <i>${h(w.en)}</i></div>` : ''}<div class="sub" style="margin-top:8px"><i>${h(w.ex)}</i></div>
      ${S.userWords[w.id]?.mine ? `<div class="sub" style="margin-top:8px">✍️ Tu oración: ${h(S.userWords[w.id].mine)}</div>` : ''}
      <div class="row" style="justify-content:center"><button class="btn bad" data-grade="0">Otra vez</button><button class="btn good" data-grade="1">La sabía</button></div>`
    : `<div class="sub">¿Qué significa? Antes de mostrar, di en voz alta una oración NUEVA tuya con esta expresión.</div>
      <div class="row" style="justify-content:center"><button class="btn primary" data-reveal>Mostrar</button></div>`}
  </div>`;
}

function viewPlan() {
  const ph = C.PHASES.find((p) => p.id === ui.phase);
  const days = C.allDays().filter((d) => d >= ph.from && d <= ph.to);
  const known = knownSet();
  return `<h1>Plan hasta Nueva York</h1><div class="sub">${C.totalDays()} días · ${fmtDate(C.START)} → ${fmtDate(C.END)}</div>
  <div class="filters">${C.PHASES.map((p) => `<button class="${p.id === ui.phase ? 'on' : ''}" data-phase="${p.id}">Fase ${p.id}</button>`).join('')}</div>
  <div class="card"><b>${h(ph.name)}</b><div class="sub">${fmtDate(ph.from)} → ${fmtDate(ph.to)}</div><div style="margin-top:6px">${h(ph.goal)}</div></div>
  <div class="card">${days.map((d) => {
    const p = dayProgress(d);
    const terms = (S.days[d]?.words ? S.days[d].words.map((id) => BY_ID[id]).filter(Boolean) : C.wordsForDay(BANK, known, d)).map((w) => w.term);
    const pill = p.full ? '<span class="pill ok">✓</span>' : p.done ? `<span class="pill">${p.done}/${p.total}</span>` : d < TODAY ? '<span class="pill muted">—</span>' : '';
    return `<div class="dayrow" data-open="${d}">
      <div><b>${d === TODAY ? '👉 ' : ''}${fmtDate(d)}</b> <span class="sub">· Día ${C.dayNumber(d)}${C.LIGHT_DAYS.has(d) ? ' · liviano' : ''}</span>
      <div class="terms">${C.weekday(d) === 0 ? 'Repaso semanal' : terms.length ? h(terms.join(' · ')) : 'Banco pendiente'}</div></div>${pill}</div>`;
  }).join('')}</div>`;
}

function viewWords() {
  const all = [...BANK, ...S.custom];
  const filt = { all: () => true, new: (w) => statusOf(w.id) === 'new', learning: (w) => statusOf(w.id) === 'learning',
    mastered: (w) => statusOf(w.id) === 'mastered', known: (w) => statusOf(w.id) === 'known', mine: (w) => w.custom }[ui.filter];
  const q = ui.q.toLowerCase();
  const list = all.filter(filt).filter((w) => !q || (w.term + ' ' + w.es).toLowerCase().includes(q));
  const labels = { all: 'Todas', learning: 'Aprendiendo', mastered: 'Dominadas', known: 'Ya sabía', new: 'Sin ver', mine: 'Mías' };
  return `<h1>Palabras</h1><div class="sub">${all.length} en el banco · las que marques como "ya la sabía" no se repiten.</div>
  <details class="card" style="margin-top:12px"><summary><b>+ Agregar mi propia palabra o frase</b></summary>
    <label class="small">Palabra / frase en inglés</label><input type="text" id="nw-term" placeholder="ej. bite the bullet">
    <label class="small">Significado</label><input type="text" id="nw-es" placeholder="ej. aguantar algo difícil">
    <label class="small">Ejemplo</label><input type="text" id="nw-ex" placeholder="ej. I just bit the bullet and called them.">
    <div class="row"><button class="btn primary" data-add>Agregar al repaso</button></div></details>
  <input type="search" id="q" placeholder="Buscar…" value="${h(ui.q)}" style="margin-top:6px">
  <div class="filters">${Object.entries(labels).map(([k, l]) => `<button class="${k === ui.filter ? 'on' : ''}" data-filter="${k}">${l}</button>`).join('')}</div>
  ${list.length ? list.map((w) => wordCard(w, { compact: true })).join('') : '<div class="empty">Nada por aquí.</div>'}`;
}

function viewProgress() {
  const elapsed = C.allDays().filter((d) => d <= TODAY);
  const fullDays = elapsed.filter((d) => dayProgress(d).full).length;
  const vals = Object.values(S.userWords);
  const count = (s) => vals.filter((u) => u.status === s).length;
  const pad = C.weekday(C.START);
  const fillers = C.allDays().filter((d) => S.days[d]?.fillers !== '' && S.days[d]?.fillers != null).map((d) => ({ d, v: +S.days[d].fillers }));
  const maxF = Math.max(1, ...fillers.map((f) => f.v));
  return `<h1>Progreso</h1><div class="sub">${Math.max(0, C.diffDays(TODAY, C.TRIP))} días para Nueva York 🗽</div>
  <div class="stats" style="margin-top:12px">
    <div class="stat"><b>${streak()}</b>racha de días 🔥</div>
    <div class="stat"><b>${fullDays}/${elapsed.length}</b>días cumplidos</div>
    <div class="stat"><b>${count('learning') + count('mastered')}</b>expresiones aprendidas</div>
    <div class="stat"><b>${count('mastered')}</b>dominadas</div>
    <div class="stat"><b>${dueCards().length}</b>tarjetas para hoy</div>
    <div class="stat"><b>${count('known')}</b>ya conocidas</div>
  </div>
  <h2>Calendario hasta el viaje</h2>
  <div class="card"><div class="cal">${['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((x) => `<div class="blank">${x}</div>`).join('')}
    ${'<div class="blank"></div>'.repeat(pad)}
    ${C.allDays().map((d) => { const p = dayProgress(d); return `<div data-open="${d}" class="${p.full ? 'full' : p.done ? 'part' : ''} ${d === TODAY ? 'today' : ''}">${+d.slice(8)}</div>`; }).join('')}
  </div></div>
  <h2>Muletillas por grabación</h2>
  <div class="card">${fillers.length ? `<div class="bars">${fillers.slice(-30).map((f) => `<div title="${f.d}: ${f.v}" style="height:${(f.v / maxF) * 100}%"></div>`).join('')}</div>
    <div class="sub" style="margin-top:6px">Primera: ${fillers[0].v} · Última: ${fillers.at(-1).v}</div>` : '<div class="sub">Registra cuántas muletillas cuentas en tus grabaciones para ver la tendencia.</div>'}</div>
  <h2>Datos</h2>
  <div class="card sub">Todo se guarda sólo en este teléfono. Haz una copia de seguridad cada tanto.
    <div class="row"><button class="btn" data-export>Exportar copia</button>
    <label class="btn">Importar copia<input type="file" accept="application/json" id="import" hidden></label>
    <button class="btn" data-copyknown>Copiar conocidas (para known.txt)</button></div></div>`;
}

// ---------------- Render + eventos ----------------
const $view = document.getElementById('view');
function render() {
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.tab));
  document.getElementById('countdown').textContent = TODAY < C.START ? `Empieza ${fmtDate(C.START)}` : `Día ${Math.min(C.dayNumber(TODAY), C.totalDays())}/${C.totalDays()}`;
  $view.innerHTML = { today: viewToday, plan: viewPlan, words: viewWords, progress: viewProgress }[ui.tab]();
}
const go = (tab, opts = {}) => { Object.assign(ui, { tab }, opts); render(); window.scrollTo(0, 0); };

document.querySelector('.tabs').addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) go(t.dataset.tab); });

$view.addEventListener('click', async (e) => {
  const el = e.target.closest('button, [data-open]');
  if (!el) return;
  const ds = el.dataset;
  if (ds.say) return say(ds.say);
  if (ds.go) return go('today', { date: ds.go === 'today' ? clampDate(TODAY) : clampDate(C.addDays(ui.date, +ds.go)) });
  if (ds.open) return go('today', { date: ds.open });
  if (ds.phase) return go('plan', { phase: +ds.phase });
  if (ds.filter) return go('words', { filter: ds.filter });
  if (ds.known) { setKnown(ds.known, ds.on === '1'); ui.review = null; return render(); }
  if ('reveal' in ds) { ui.revealed = true; return render(); }
  if ('gstart' in ds) {
    const items = C.grammarQuiz(ui.date).map((x) => ({ ...x, opts: [...x.opts].sort(() => Math.random() - 0.5) })).sort(() => Math.random() - 0.5);
    ui.gq = { d: ui.date, items, i: 0, score: 0, picked: null };
    return render();
  }
  if ('gclose' in ds) { ui.gq = null; return render(); }
  if (ds.gpick && ui.gq && !ui.gq.picked) {
    ui.gq.picked = ds.gpick;
    if (ds.gpick === ui.gq.items[ui.gq.i].ok) ui.gq.score++;
    return render();
  }
  if ('gnext' in ds && ui.gq) {
    ui.gq.i++; ui.gq.picked = null;
    if (ui.gq.i >= ui.gq.items.length) {
      const rec = day(ui.gq.d);
      rec.grammarScore = ui.gq.score;
      if (C.tasksFor(ui.gq.d).some((t) => t.id === 'grammar')) rec.done.grammar = true;
      save();
    }
    return render();
  }
  if ('practice' in ds) {
    ui.practice = true; ui.revealed = false;
    ui.review = Object.entries(S.userWords).filter(([, u]) => u.status === 'learning' || u.status === 'mastered')
      .map(([id]) => id).filter((id) => BY_ID[id]).sort(() => Math.random() - 0.5);
    return render();
  }
  if (ds.grade) {
    const id = ui.review.shift();
    grade(id, ds.grade === '1');
    if (ds.grade === '0') ui.review.push(id); // vuelve al final de la cola de hoy
    ui.revealed = false;
    if (!ui.review.length && !ui.practice) day(TODAY).done.review = true, save();
    return render();
  }
  if ('add' in ds) {
    const term = document.getElementById('nw-term').value.trim();
    if (!term) return;
    const w = { id: 'c' + Date.now(), term, es: document.getElementById('nw-es').value.trim(), ex: document.getElementById('nw-ex').value.trim(), type: 'mía', custom: true };
    S.custom.push(w); BY_ID[w.id] = w;
    S.userWords[w.id] = { status: 'learning', box: 0, due: C.addDays(TODAY, 1), seen: TODAY };
    save(); return render();
  }
  if ('export' in ds) {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const file = new File([blob], `road-to-fluency-${TODAY}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
    return a.click();
  }
  if (ds.copymine) {
    const lines = dayWords(ds.copymine).filter((w) => S.userWords[w.id]?.mine?.trim()).map((w, i) => `${i + 1}. ${w.term}: ${S.userWords[w.id].mine.trim()}`);
    if (!lines.length) return toast('Primero escribe al menos una oración en los recuadros ✍️.');
    const txt = `Corrígeme estas oraciones. Dime si suenan naturales para un nativo de EE. UU. y cómo lo diría él:\n${lines.join('\n')}`;
    await navigator.clipboard?.writeText(txt).catch(() => {});
    return toast('Copiado. Pégalo en tu chat con Claude.');
  }
  if ('copyknown' in ds) {
    const terms = [...BANK, ...S.custom].filter((w) => statusOf(w.id) === 'known').map((w) => w.term).join('\n');
    await navigator.clipboard?.writeText(terms).catch(() => {});
    return alert(terms ? `Copiado:\n\n${terms}` : 'Todavía no marcaste ninguna.');
  }
});

$view.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.task) { day(ui.date).done[t.dataset.task] = t.checked; save(); render(); }
  if (t.id === 'import' && t.files[0]) {
    t.files[0].text().then((txt) => { const data = JSON.parse(txt); if (!data.days) throw 0; S = { ...blank(), ...data }; save(); boot(); alert('Copia importada.'); })
      .catch(() => alert('Archivo no válido.'));
  }
});
$view.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.field) { day(ui.date)[t.dataset.field] = t.value; save(); }
  if (t.dataset.mine) { (S.userWords[t.dataset.mine] ||= { status: 'learning', box: 0, due: TODAY, seen: TODAY }).mine = t.value; save(); }
  if (t.id === 'q') { ui.q = t.value; const pos = t.selectionStart; render(); const q = document.getElementById('q'); q.focus(); q.setSelectionRange(pos, pos); }
});

function boot() {
  for (const u of Object.values(S.userWords)) if (u.status === 'learning' && !u.box && u.seen && u.due > TODAY) u.due = u.seen <= TODAY ? TODAY : u.due;
  save();
  BY_ID = Object.fromEntries([...BANK, ...S.custom].map((w) => [w.id, w]));
  ui.review = null;
  render();
}

(async () => {
  const [bank, known] = await Promise.all([
    fetch('data/words.json').then((r) => r.json()),
    fetch('data/known.txt').then((r) => r.text()),
  ]);
  BANK = bank; REPO_KNOWN = C.parseKnown(known);
  boot();
  // Abrir un día concreto desde la notificación: ...index.html#2026-12-09
  if (/^#\d{4}-\d{2}-\d{2}$/.test(location.hash)) go('today', { date: clampDate(location.hash.slice(1)) });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
