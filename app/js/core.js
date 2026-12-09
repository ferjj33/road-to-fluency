// Road to Fluency — núcleo compartido (lo usan la app del celular y el script de notificación).
// Sin dependencias: funciona en el navegador (ES module) y en Node 18+.

export const START = '2026-12-08';
export const END = '2027-04-06';   // el 7 de abril viaja a Nueva York
export const TRIP = '2027-04-07';
export const WORDS_PER_DAY = 5;
// Intervalos (en días) de repetición espaciada por "caja" Leitner. Caja 6 = dominada.
export const SRS_INTERVALS = [1, 2, 4, 7, 15, 30];

export const PHASES = [
  { id: 1, name: 'Base y adiós a las muletillas', from: '2026-12-08', to: '2027-01-10',
    goal: 'Reemplazar "eh / este / like" por frases puente, reacciones y respuestas cortas de uso diario. Medir muletillas cada semana.' },
  { id: 2, name: 'Velocidad, shadowing e inglés informal', from: '2027-01-11', to: '2027-02-14',
    goal: 'Ritmo y entonación estadounidense con shadowing diario, connected speech (gonna, wanna, lemme) y el registro informal de la calle.' },
  { id: 3, name: 'Marketing y clientes', from: '2027-02-15', to: '2027-03-21',
    goal: 'Reuniones con clientes: small talk de apertura, presentar resultados y métricas, recibir feedback, negociar alcance y presupuesto.' },
  { id: 4, name: 'Modo Nueva York', from: '2027-03-22', to: '2027-04-06',
    goal: 'Simulaciones de situaciones reales en NYC (deli, bar, subway, eventos, Uber), repaso intensivo y comparación con tu grabación del día 1.' },
];

// Días "livianos" (fiestas): sólo vocabulario + repaso.
export const LIGHT_DAYS = new Set(['2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01']);

// ---------- Fechas (siempre en UTC para evitar problemas de horario de verano) ----------
export const parse = (d) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
export const fmt = (ms) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (d, n) => fmt(parse(d) + n * 864e5);
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const weekday = (d) => new Date(parse(d)).getUTCDay(); // 0 = domingo
export const WEEKDAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Fecha de hoy (YYYY-MM-DD) en una zona horaria dada (o la del dispositivo). */
export function todayISO(timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function allDays() {
  const out = [];
  for (let d = START; d <= END; d = addDays(d, 1)) out.push(d);
  return out;
}
export const totalDays = () => diffDays(START, END) + 1;
export const dayNumber = (d) => diffDays(START, d) + 1;
export const inPlan = (d) => d >= START && d <= END;
export const isWordDay = (d) => inPlan(d) && weekday(d) !== 0; // domingo = repaso semanal
export const phaseFor = (d) => PHASES.find((p) => d >= p.from && d <= p.to) || (d < START ? PHASES[0] : PHASES[3]);

/** Índice del día de palabras (0, 1, 2…) contando sólo los días con palabras nuevas. */
export function wordDayIndex(d) {
  let i = 0;
  for (let x = START; x < d; x = addDays(x, 1)) if (isWordDay(x)) i++;
  return i;
}

// ---------- Vocabulario ----------
export const norm = (t) => t.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Lee known.txt: una palabra/frase por línea, '#' = comentario. */
export function parseKnown(text) {
  return new Set(text.split('\n').map((l) => l.replace(/#.*/, '')).map(norm).filter(Boolean));
}

/**
 * Palabras asignadas a un día. Determinista: mismo banco + mismas conocidas => mismas palabras,
 * así la notificación y la app muestran lo mismo.
 */
export function wordsForDay(bank, knownSet, d) {
  if (!isWordDay(d)) return [];
  const queue = bank.filter((w) => !knownSet.has(norm(w.term)));
  const i = wordDayIndex(d) * WORDS_PER_DAY;
  return queue.slice(i, i + WORDS_PER_DAY);
}

// ---------- Tareas del día ----------
const SPEAK = {
  1: [
    'Grábate 2 min contando tu fin de semana. Escúchate y cuenta las muletillas (eh, este, like, you know). Anota el número.',
    'Pausa en vez de muletilla: responde 5 preguntas en voz alta. Cuando dudes, haz silencio 1 segundo o usa una frase puente del banco.',
    'Describe tu trabajo en 90 segundos usando al menos 3 expresiones del día.',
    'Self-talk: narra en inglés, en voz alta, 5 minutos de lo que estás haciendo (cocinar, caminar, ordenar).',
    'Opinión en 60 s sobre una noticia: postura → razón → ejemplo. Usa "The way I see it" o "I\'d say".',
    'Repite la grabación del lunes con el mismo tema y compara el conteo de muletillas.',
  ],
  2: [
    'Shadowing 10 min: elige un clip de 1 min con transcripción. Léelo, luego repítelo pegado al audio 5 veces imitando la entonación.',
    'Drill 4-3-2: cuenta la misma historia en 4, luego 3, luego 2 minutos. Sin bajar la claridad.',
    'Connected speech: practica gonna, wanna, lemme, gotta, "didja", "whaddaya" en 10 frases propias. Grábate.',
    'Respuestas cortas: responde 10 preguntas casuales como un nativo ("Yeah, totally", "Not really", "Kinda, yeah") en vez de frases completas.',
    'Shadowing de una escena de serie ambientada en NY (2 min): imita tono, reacciones y risas, no sólo palabras.',
    'Conversación casual de 15 min (profesor, intercambio o IA en modo voz) sobre planes, comida o series. Anota 3 cosas que no te salieron.',
  ],
  3: [
    'Apertura de reunión: 2 min de small talk con un cliente (fin de semana, clima, viajes) y transición natural a la agenda.',
    'Presenta los resultados de una campaña en 2 min: qué funcionó, métricas clave ("CTR is up 20%") y próximo paso.',
    'Feedback del cliente: responde a 3 críticas a tu propuesta con calma ("I hear you", "That\'s fair", "Let me take that back to the team").',
    'Pitch de 90 s de una idea o servicio de marketing, sin notas. Grábalo y escúchalo como si fueras el cliente.',
    'Negociación simulada de 5 min: el cliente quiere más alcance por el mismo presupuesto. Negocia sin decir que no de frente.',
    'Sesión de 20-30 min con profesor o IA simulando una reunión real con tu cliente. Pide corrección de naturalidad.',
  ],
  4: [
    'NYC: pide en un deli o bodega y en una cafetería (customizar, preguntar, pagar, "Can I get a…?", "For here or to go?"). Haz el role-play completo.',
    'NYC: charla de 3 min con un bartender o en una fila: de dónde eres, qué haces, recomendaciones. Termina la charla con naturalidad.',
    'NYC: perdido en el subway. Pide indicaciones, entiende la respuesta rápida y confirma ("So I take the Q uptown?").',
    'NYC: evento de networking o after-office. Preséntate, cuenta qué haces en marketing en 30 s y haz 3 preguntas de seguimiento.',
    'NYC: improvisa 5 situaciones de 60 s (reserva mal hecha, Uber, tienda, cumplido, pedir una foto). Sin preparación.',
    'Re-graba el audio del día 1 y compara. Luego 30 min de conversación libre: cero español y menos de 3 muletillas por minuto.',
  ],
};
const LISTEN = {
  1: ['Podcast en inglés de EE. UU. con transcripción (20 min). Anota 3 frases naturales.',
      'Serie o video en inglés con subtítulos en inglés (20 min). Pausa y repite 3 frases.'],
  2: ['Mismo clip del shadowing: escúchalo 3 veces sin texto y anota lo que se reduce o se une.',
      'Podcast a velocidad 1.0x, sin subtítulos (20 min). Resume en voz alta en 1 minuto.'],
  3: ['Podcast o webinar de marketing en inglés estadounidense (20 min). Anota 5 expresiones que usarías con un cliente.',
      'Escucha una reunión, entrevista o panel real en YouTube y anota cómo interrumpen, discrepan y cierran temas.'],
  4: ['Videos de YouTube grabados en la calle en Nueva York (vlogs, entrevistas callejeras), 20 min sin subtítulos. Anota cómo hablan de verdad.',
      'Escena de una serie ambientada en NY sin subtítulos. Objetivo: entender el 80% sin pausar.'],
};

// ---------- Gramática: un tema por semana, ordenado por los fallos del diagnóstico (bloque 2: 21/40) ----------
// Semanas de lunes a domingo; la semana 0 empieza el lunes 7/12 (el plan arranca el martes 8/12).
export const GRAMMAR = [
  { title: 'Condicionales 1 y 2', rule: 'Real/posible: If + presente → will o imperativo ("If you see her, tell her"). Hipotético: If + pasado → would ("If I had time, I\'d go"). Nunca "would" después de if.',
    ex: ['If you see Sarah, tell her I said hi.', 'If I had more time, I\'d visit Brooklyn.', 'If the client says yes, we\'ll launch Monday.'],
    drill: 'Di 5 frases "If I lived in New York, I\'d…" y 5 "If the campaign works, we\'ll…".' },
  { title: 'Condicional 3, mixtos y should\'ve / could\'ve / would\'ve', rule: 'Pasado irreal: If + had + participio → would have ("If I had known, I would\'ve called"). Mixto: pasado → presente ("If I hadn\'t taken that job, I wouldn\'t be here now"). En el habla: would\'ve = "woulda", should\'ve = "shoulda".',
    ex: ['I\'d have called you if I\'d had your number.', 'If we\'d started earlier, we wouldn\'t be so stressed now.', 'You should\'ve seen his face!'],
    drill: 'Cuenta 3 decisiones de tu vida con "If I hadn\'t…, I wouldn\'t…" y 3 arrepentimientos con "I should\'ve…".' },
  { title: 'Present perfect vs past simple', rule: 'Pasado con momento terminado (yesterday, last week, in 2022) → past simple. Experiencia o algo que sigue hasta hoy (ever, never, since, for, so far) → have + participio. "Since" casi siempre pide present perfect.',
    ex: ['I\'ve never been to New York.', 'I haven\'t seen him since March.', 'We launched the campaign last Monday.'],
    drill: 'Haz 5 preguntas "Have you ever…?" y respóndelas con un detalle en past simple ("Yeah, I went there in 2019").' },
  { title: 'Repaso: condicionales y present perfect', rule: 'Semana de fiestas: repasa las tres semanas anteriores. Foco en que te salga sin pensar en conversación.',
    ex: ['If I\'d known, I would\'ve come.', 'Have you ever tried a bagel with lox?', 'If you\'re free, let\'s grab a bite.'],
    drill: 'Mezcla: 3 frases de cada tema de las semanas 1-3, en voz alta y rápido.' },
  { title: 'Modales de deducción', rule: 'Seguro: must be / must have + participio. Imposible: can\'t be / can\'t have (¡no "mustn\'t have"!). Posible: might / may / could (have). Muy usado en charla casual: "You must be tired".',
    ex: ['She must have missed the train.', 'He can\'t have seen the email, or he\'d have replied.', 'They might be stuck in traffic.'],
    drill: 'Reacciona a 5 situaciones con deducción: "He\'s not answering" → "He must be in a meeting".' },
  { title: 'Futuro: planes, going to y will', rule: 'Plan ya arreglado (con hora o reserva) → presente continuo ("I\'m meeting her at 8"). Intención o evidencia → going to. Decisión en el momento, oferta o promesa → will ("I\'ll get it").',
    ex: ['I\'m flying to New York on April 7th.', 'Look at that line, it\'s going to take forever.', 'Don\'t worry, I\'ll send it tonight.'],
    drill: 'Cuenta tu agenda de la semana próxima con presente continuo y ofrece 3 ayudas con "I\'ll…".' },
  { title: 'Used to / be used to / get used to', rule: 'used to + verbo = hábito pasado (negativo: didn\'t use to). be used to + -ing = estar acostumbrado. get used to + -ing = acostumbrarse.',
    ex: ['I didn\'t use to drink coffee.', 'I\'m used to working with US clients.', 'You\'ll get used to the noise.'],
    drill: '3 cosas que "I used to…" de chico, 3 a las que "I\'m used to…" y 2 a las que tendrás que "get used to" en NY.' },
  { title: 'Gerundio vs infinitivo', rule: 'Después de preposición, siempre -ing (look forward TO meeting, good AT presenting). -ing tras mind, enjoy, avoid, finish, suggest. Infinitivo tras decide, want, plan, hope. stop to = parar para; stop -ing = dejar de.',
    ex: ['I\'m looking forward to meeting you.', 'Would you mind closing the door?', 'We decided to postpone the launch.'],
    drill: 'Escribe un email corto a un cliente que cierre con "Looking forward to…" y pide 2 favores con "Would you mind…?".' },
  { title: 'Auxiliares en conversación', rule: 'Para acordar se repite el auxiliar del otro: "I love it" → "So do I / Me too"; "I can\'t" → "Neither can I". Question tags: "You\'re coming, aren\'t you?". Respuestas cortas: "Yes, I did / No, I haven\'t".',
    ex: ['"I really love this place." "So do I."', '"I haven\'t been there." "Neither have I."', 'It\'s great, isn\'t it?'],
    drill: 'Responde 10 frases con So/Neither + auxiliar y agrega una question tag a 5 frases tuyas.' },
  { title: 'Preguntas indirectas', rule: 'Después de "Do you know / Could you tell me / I was wondering", el orden es de afirmación: sin do/does y sujeto antes del verbo. Suenan más educadas: perfectas con clientes y en NY.',
    ex: ['Do you know where the nearest station is?', 'Could you tell me what time the meeting starts?', 'I was wondering if you had a minute.'],
    drill: 'Convierte 8 preguntas directas en indirectas (4 de trabajo, 4 de viaje).' },
  { title: 'Reported speech', rule: 'Al contar lo que alguien dijo, el tiempo retrocede: will → would, can → could, is → was. Preguntas: "asked if / asked what + orden de afirmación".',
    ex: ['She said she would call me back.', 'He asked me if I worked for an agency.', 'The client told us they were happy with the results.'],
    drill: 'Cuenta en 2 min una reunión o conversación de esta semana: qué dijo cada uno.' },
  { title: 'Perfect continuous y past perfect', rule: 'have been + -ing: actividad que empezó antes y sigue (o acaba de terminar). had been + -ing / had + participio: algo anterior a otro momento del pasado.',
    ex: ['I\'ve been working on this deck all morning.', 'We\'d been waiting for an hour when they called.', 'By the time I got there, the meeting had started.'],
    drill: 'Responde "How long have you been…?" sobre 5 cosas de tu vida y cuenta una anécdota con "had already…".' },
  { title: 'Preposiciones dependientes', rule: 'Se aprenden en bloque: good at, interested in, responsible for, depend on, focus on, aware of, in charge of, on behalf of, in terms of.',
    ex: ['I\'m not very good at small talk.', 'It depends on the budget.', 'In terms of reach, the campaign did great.'],
    drill: 'Describe tu rol en marketing usando 6 de estas preposiciones.' },
  { title: 'Artículos', rule: 'Sin artículo: generalidades ("Marketing is tough"), parques, calles y la mayoría de ciudades ("Central Park", "Fifth Avenue"). A/an: primera mención. The: algo ya conocido o único (the Empire State Building, the subway).',
    ex: ['I\'m staying at a hotel near Central Park.', 'Marketing is a tough industry.', 'Let\'s take the subway to the Brooklyn Bridge.'],
    drill: 'Describe tu itinerario de NY (5 lugares) cuidando los artículos.' },
  { title: 'Lenguaje diplomático con clientes', rule: 'Suavizar con pasado y modales: "I was wondering if…", "Would it be possible to…?", "It might be worth…", "We were thinking we could…". Suena seguro y amable a la vez.',
    ex: ['Would it be possible to push the deadline to Friday?', 'We were thinking we could test two versions first.', 'It might be worth looking at the numbers again.'],
    drill: 'Reescribe 5 pedidos directos a un cliente ("Send me the brief") en versión diplomática.' },
  { title: 'Repaso intensivo 1: condicionales y deducción', rule: 'Tus dos puntos más débiles en el diagnóstico. Esta semana tienen que salirte automáticos.',
    ex: ['If I\'d known it was this good, I\'d have come sooner.', 'You must be exhausted after the flight.', 'If you\'re ever in Buenos Aires, let me know.'],
    drill: 'Role-play NYC usando al menos 2 condicionales y 2 deducciones por situación.' },
  { title: 'Repaso intensivo 2: todo lo que fallaste', rule: 'Present perfect con since, used to, look forward to + -ing, would you mind + -ing, preguntas indirectas, So do I.',
    ex: ['I haven\'t been here since 2019.', 'Would you mind taking a picture of us?', 'Do you know what time it closes?'],
    drill: 'Pídele a una IA 20 frases mezcladas para completar sobre estos temas y apunta las que fallas.' },
  { title: 'Tiempos para contar historias', rule: 'Para narrar: past simple (los hechos), past continuous (el fondo: "I was walking…"), past perfect (algo anterior). Te va a servir para contar tu viaje.',
    ex: ['I was walking down Fifth Avenue when it started raining.', 'We had just sat down when the waiter came.', 'It turned out the place was closed.'],
    drill: 'Cuenta en 2 min la mejor historia de un viaje anterior usando los tres tiempos.' },
];
export const grammarFor = (d) => GRAMMAR[Math.min(GRAMMAR.length - 1, Math.max(0, Math.floor((diffDays(START, d) + 1) / 7)))];
const GRAMMAR_DAILY = {
  1: (g) => 'Lee la regla y los ejemplos de la semana en voz alta y escribe 3 frases propias.',
  2: (g) => (g === GRAMMAR[0] ? 'Lee la regla y los ejemplos en voz alta. Luego: ' : 'Drill: ') + g.drill,
  3: (g) => 'Traduce mentalmente 5 cosas de tu día al inglés usando el tema de la semana.',
  4: (g) => 'Drill en voz alta, sin escribir: ' + g.drill,
  5: (g) => 'Pídele a una IA o a tu profe 10 ejercicios de "' + g.title + '" y corrígelos.',
  6: (g) => 'Usa el tema de la semana al menos 3 veces en tu práctica oral de hoy.',
};

/** Tareas del día: [{id, label, detail, minutes}] */
export function tasksFor(d) {
  const p = phaseFor(d).id;
  const wd = weekday(d);
  const review = { id: 'review', label: 'Repaso espaciado', detail: 'Haz todas las tarjetas pendientes de hoy (sección Repaso).', minutes: 10 };
  if (LIGHT_DAYS.has(d)) {
    return [
      { id: 'vocab', label: '5 expresiones nuevas (día liviano)', detail: 'Escúchalas 🔊 y repite cada ejemplo 3 veces.', minutes: 10 },
      review,
    ];
  }
  if (wd === 0) {
    return [
      review,
      { id: 'write', label: 'Escritura semanal', detail: 'Escribe un párrafo de unas 150 palabras usando 8 expresiones de la semana y el tema de gramática. Luego léelo en voz alta.', minutes: 15 },
      { id: 'listen', label: 'Escucha larga', detail: '30-45 min de una serie o película en inglés, sin subtítulos en español.', minutes: 40 },
    ];
  }
  return [
    { id: 'vocab', label: '5 expresiones nuevas', detail: 'Escúchalas 🔊, repite cada ejemplo 3 veces y escribe una oración propia (idealmente sobre tu trabajo) con cada una.', minutes: 15 },
    { id: 'grammar', label: 'Gramática: ' + grammarFor(d).title, detail: GRAMMAR_DAILY[wd](grammarFor(d)), minutes: 10 },
    { id: 'speak', label: 'Práctica oral', detail: SPEAK[p][wd - 1], minutes: 15 },
    { id: 'listen', label: 'Escucha', detail: LISTEN[p][wd % 2], minutes: 20 },
    review,
  ];
}
