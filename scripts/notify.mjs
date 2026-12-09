// Envía la notificación matutina con las 5 expresiones del día vía ntfy.sh (gratis, sin cuenta).
// Uso local:   DRY_RUN=1 node scripts/notify.mjs            (muestra el mensaje sin enviarlo)
//              DATE=2026-12-09 DRY_RUN=1 node scripts/notify.mjs
// En GitHub Actions lo ejecuta .github/workflows/daily.yml cada mañana.
import { readFileSync } from 'node:fs';
import * as C from '../app/js/core.js';

const TZ = process.env.TZ_NAME || 'America/Argentina/Buenos_Aires';
const TOPIC = process.env.NTFY_TOPIC;
const APP_URL = process.env.APP_URL || '';
const DATE = process.env.DATE || C.todayISO(TZ);
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const bank = JSON.parse(read('../app/data/words.json'));
const known = C.parseKnown(read('../app/data/known.txt'));

if (DATE === C.TRIP && TOPIC && !process.env.DRY_RUN) {
  await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic: TOPIC, title: 'Today\'s the day 🗽', message: '120 days of work. Now go talk to New York. You got this.', tags: ['statue_of_liberty'] }) });
  process.exit(0);
}
if (!C.inPlan(DATE)) { console.log(`${DATE} está fuera del plan (${C.START} → ${C.END}). Nada que enviar.`); process.exit(0); }

const words = C.wordsForDay(bank, known, DATE);
const phase = C.phaseFor(DATE);
const tasks = C.tasksFor(DATE);

const title = `Día ${C.dayNumber(DATE)}/${C.totalDays()} · ${words.length ? 'Tus 5 expresiones' : 'Repaso'}`;
const lines = [];
if (words.length) {
  words.forEach((w, i) => lines.push(`${i + 1}. ${w.term} — ${w.es}\n   "${w.ex}"${w.pron ? `\n   🗣 ${w.pron}` : ''}`));
} else if (C.isWordDay(DATE)) {
  lines.push('⚠️ Se terminó el banco: agrega el próximo lote a app/data/words.json.');
} else {
  lines.push('Domingo: repaso semanal, escritura y escucha larga.');
}
lines.push('', `Fase ${phase.id}: ${phase.name}`, `📐 Gramática de la semana: ${C.grammarFor(DATE).title}`, ...tasks.map((t) => `☐ ${t.label} (${t.minutes}′)`));
const message = lines.join('\n');

if (process.env.DRY_RUN || !TOPIC) {
  console.log(`--- ${title} ---\n${message}`);
  if (!TOPIC && !process.env.DRY_RUN) console.error('\nFalta NTFY_TOPIC: no se envió nada.');
  process.exit(0);
}

const res = await fetch('https://ntfy.sh/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ topic: TOPIC, title, message, tags: ['us', 'books'], priority: 4, ...(APP_URL && { click: `${APP_URL}#${DATE}` }) }),
});
if (!res.ok) { console.error('ntfy respondió', res.status, await res.text()); process.exit(1); }
console.log('Notificación enviada:', title);
