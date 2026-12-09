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
    'Self-talk: narra en voz alta 5 min de lo que estás haciendo, siempre con contracciones (I\'m, it\'s, we\'re, I\'ve). Si dudas, di "um", nunca "eh".',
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
    'Re-graba las 4 preguntas del diagnóstico, ponlas en Desktop/Ingles/audios y pídele a Claude que las compare con las del 8/12. Luego 30 min de conversación libre.',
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
  { title: 'Contar historias en pasado', rule: 'En tus audios pasaste al presente en medio de las historias ("I have to talk", "they like"). Si empezaste en pasado, sigue en pasado: had to, liked, handled. Make a mistake (no "have"). Last weekend / last week, sin "in the".',
    ex: ['So I had to call the client and explain what happened.', 'They appreciated our honesty and how we handled it.', 'Last weekend I went to a great sushi place.'],
    drill: 'Vuelve a contar la historia del presupuesto gastado en un día (pregunta 2 del diagnóstico) en 90 s, todo en pasado y con contracciones.' },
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
  { title: 'Pronombres relativos: who, which, that', rule: 'Who sólo para personas. Para cosas y lugares: that o which ("mistakes that are easy to fix", "places that tourists don\'t visit"). En tus audios usaste "who" para cosas dos veces.',
    ex: ['Most of the mistakes are easy to fix, but they\'re hard to explain.', 'I want to see the parts of New York that tourists don\'t usually visit.', 'The client who called yesterday wants a new proposal.'],
    drill: 'Describe 5 cosas de tu trabajo y 5 lugares de NY con that / which / who.' },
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
  { title: 'Repaso final: preposiciones y contar tu viaje', rule: 'Preposiciones fijas (good at, depend on, interested in, in charge of, in terms of) y narración en pasado con past continuous para el fondo ("I was walking…"). Te va a servir para contar tu viaje.',
    ex: ['I was walking down Fifth Avenue when it started raining.', 'We had just sat down when the waiter came.', 'It turned out the place was closed.'],
    drill: 'Cuenta en 2 min la mejor historia de un viaje anterior usando los tres tiempos.' },
];
// Ejercicios de gramática: "frase|correcta|incorrecta|incorrecta|por qué". Las semanas de repaso mezclan otras.
const Q = {
  0: `If it ___ tomorrow, we'll move the shoot indoors.|rains|will rain|would rain|Posible: if + presente (nunca will después de if).
If I ___ you, I'd take the job.|were|am|would be|Hipotético: if + pasado ("were" para todas las personas).
If you're free later, ___ me a text.|send|you'll send|would send|If + presente → imperativo.
What would you do if you ___ the lottery?|won|win|would win|Hipotético: if + pasado.
If the client ___ the budget, we'll add a video.|approves|will approve|would approve|Posible: if + presente → will.
I ___ to New York more often if flights were cheaper.|'d go|'ll go|go|Hipotético → would.
If we don't hurry, we ___ the train.|'ll miss|'d miss|miss|Posible → will.
If I had more time, I ___ a course.|'d take|'ll take|took|Hipotético → would.`,
  1: `If I ___ about the party, I would have come.|had known|knew|would have known|Condicional 3: if + had + participio.
We ___ the account if we had answered faster.|would have kept|would keep|had kept|Resultado en el pasado → would have.
If I hadn't studied marketing, I ___ in this industry now.|wouldn't be|wouldn't have been|won't be|Mixto: condición pasada → resultado presente.
You ___ the show last night. It was amazing!|should've seen|should see|must see|Should have + participio: lo que convenía en el pasado.
I ___ called, but my phone died.|would've|will have|would|Would have = lo habría hecho.
If she ___ the earlier flight, she'd be here by now.|had taken|took|would take|Mixto: condición en el pasado.
We ___ tested it first. Now we have to redo everything.|should have|must have|would|Arrepentimiento → should have.
If I'd left earlier, I ___ stuck in traffic.|wouldn't have gotten|wouldn't get|didn't get|Condicional 3 → would have + participio.`,
  2: `I ___ sushi in New York last year.|had|have had|have|"Last year" es un momento terminado → past simple.
___ a Broadway show?|Have you ever seen|Did you ever saw|Do you ever see|"Ever" (experiencia) → present perfect.
We ___ three new clients so far this year.|'ve signed|signed|sign|"So far" → present perfect.
She ___ here since 2021.|'s worked|works|worked|"Since" → present perfect.
When ___ the campaign?|did you launch|have you launched|you launched|"When" pregunta por un momento → past simple.
I ___ my passport yet.|haven't renewed|didn't renew|don't renew|"Yet" → present perfect.
They ___ the office two weeks ago.|moved|have moved|move|"Ago" → past simple.
This is the first time I ___ to the US.|'ve been|went|am|"The first time" → present perfect.`,
  3: `Last week the client ___ us with a huge request.|called|calls|has called|Historia terminada → past simple.
So I ___ to talk to the client and explain everything.|had|have|has|Contando el pasado: had to, no have to.
They ___ our honesty.|appreciated|appreciate|are appreciating|Mantén el pasado durante toda la historia.
He ___ a big mistake with the budget.|made|had|did|Colocación fija: make a mistake.
We ___ through Brooklyn when it started to rain.|were walking|walked|are walking|Acción en curso interrumpida → past continuous.
By the time I noticed, the account ___ the whole budget.|had spent|spent|has spent|Algo anterior a otro momento pasado → past perfect.
___ weekend I went to a great sushi place.|Last|In the last|The last|"Last weekend" va sin preposición ni artículo.
In the end, everything ___ fine.|turned out|turns out|has turned out|Cierre de la historia en pasado.`,
  4: `You ___ be exhausted after that flight.|must|can't|should have|Deducción segura en presente → must.
That ___ be Mike. He's in Chicago this week.|can't|mustn't|must|Imposible → can't (no mustn't).
She's not replying. She ___ be in a meeting.|might|must to|can't have|Posibilidad → might.
The lights are off. They ___ gone home.|must have|can't have|should|Deducción segura sobre el pasado → must have.
He ___ read my email. He asked the same question again.|can't have|mustn't have|must have|Imposible en el pasado → can't have.
I ___ left my keys at the office. I'm not sure.|might have|must|can't|Posible en el pasado → might have.
"I've been working since 6 a.m." "You ___ be starving!"|must|might have|can't|Reacción típica: must be.
The deal ___ fallen through. They're still negotiating.|can't have|must have|might|Imposible → can't have.`,
};
const MIX = { 15: [0, 1, 3, 4], 16: [0, 1, 2, 3, 4] };
const parseQ = (txt) => txt.trim().split('\n').map((l) => { const [s, ok, a, b, why] = l.split('|'); return { s, ok, opts: [ok, a, b], why }; });
export const weekIndex = (d) => Math.min(GRAMMAR.length - 1, Math.max(0, Math.floor((diffDays(START, d) + 1) / 7)));
/** Ejercicios de la semana (vacío si todavía no se cargaron). */
export function grammarQuiz(d) {
  const i = weekIndex(d);
  if (Q[i]) return parseQ(Q[i]);
  if (MIX[i]) return MIX[i].flatMap((j) => (Q[j] ? parseQ(Q[j]).slice(0, 4) : []));
  return [];
}
export const grammarFor = (d) => GRAMMAR[weekIndex(d)];
const GRAMMAR_DAILY = {
  1: (g) => 'Lee la regla y los ejemplos de la semana en voz alta y escribe 3 frases propias.',
  2: (g) => (g === GRAMMAR[0] ? 'Lee la regla y haz los ejercicios de la tarjeta de gramática. Luego, en voz alta: ' : 'Ejercicios de la tarjeta + drill: ') + g.drill,
  3: (g) => 'Traduce mentalmente 5 cosas de tu día al inglés usando el tema de la semana.',
  4: (g) => 'Drill en voz alta, sin escribir: ' + g.drill,
  5: (g) => 'Repite los ejercicios de la tarjeta de gramática hasta sacar 8/8.',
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
    { id: 'vocab', label: '5 expresiones nuevas', detail: 'Lee la explicación en inglés, escucha los 3 ejemplos 🔊 y repítelos. Después escribe tu propia oración en el recuadro ✍️ de cada una y cópialas para que Claude las corrija.', minutes: 20 },
    { id: 'grammar', label: 'Gramática: ' + grammarFor(d).title, detail: GRAMMAR_DAILY[wd](grammarFor(d)), minutes: 10 },
    { id: 'speak', label: 'Práctica oral', detail: SPEAK[p][wd - 1], minutes: 15 },
    { id: 'listen', label: 'Escucha', detail: LISTEN[p][wd % 2], minutes: 20 },
    review,
  ];
}

// ---------- Audio pregrabado (voz Samantha, EE. UU.) ----------
// Cada texto con 🔊 tiene un mp3 en app/audio/<clave>.mp3, generado en la Mac con scripts/build-audio.mjs.
export const speakText = (t) => String(t).replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
export function audioKey(t) {
  const s = speakText(t);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
/** Todos los textos de gramática que tienen 🔊 (ejemplos y frases completas de los ejercicios). */
export function grammarTexts() {
  return [...GRAMMAR.flatMap((g) => g.ex), ...Object.values(Q).flatMap((t) => parseQ(t).map((x) => x.s.replace('___', x.ok)))];
}
