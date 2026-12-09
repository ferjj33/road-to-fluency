# Road to Fluency: plan, arquitectura y modelo de datos

**Período:** martes 8 de diciembre de 2026 → martes 6 de abril de 2027 (120 días, 103 con expresiones nuevas y 17 domingos de repaso). El **7 de abril** viajas a Nueva York.
**Meta:** pasar de B1 a un inglés estadounidense natural y seguro, en reuniones con clientes de marketing y en conversaciones informales en Nueva York.

---

## 1. Arquitectura recomendada

### Decisión: app web instalable (PWA) + notificación por ntfy

| Pieza | Qué es | Costo |
|---|---|---|
| **App** (`app/`) | HTML + CSS + JS sin frameworks. Se instala en la pantalla de inicio del celular y funciona sin conexión gracias al service worker. | $0 |
| **Datos** | `localStorage` del teléfono: progreso, palabras conocidas y repaso. Tiene botón de copia de seguridad (JSON). | $0 |
| **Hosting** | GitHub Pages (se publica solo con cada push). | $0 |
| **Notificación 8:00** | GitHub Actions (cron) ejecuta `scripts/notify.mjs` y manda las 5 expresiones a la app gratuita **ntfy** del celular (iOS y Android). | $0 |
| **Contenido** | `app/data/words.json` (banco) y `app/data/known.txt` (lo que ya sabes). Lo leen tanto la app como el notificador. | $0 |

**Por qué esta opción**
- **Sin compilar, sin tiendas, sin cuentas de desarrollador.** Una app nativa (React Native, Flutter) exige Xcode o Android Studio, firmar la app y, en iPhone, renovar la instalación cada 7 días sin una cuenta paga de $99 al año.
- **Notificaciones fiables en iOS y Android.** Una PWA no puede programar notificaciones locales a una hora fija (esa API nunca salió de la etapa experimental). Por eso un servidor gratuito (GitHub Actions) las envía por push con ntfy, que es una app estable y gratuita.
- **La computadora es opcional.** El cron corre en la nube de GitHub. La notebook sólo se usa para editar contenido cuando quieras.
- **Mantenimiento mínimo.** Hay un solo archivo de lógica compartida (`app/js/core.js`). Para agregar vocabulario sólo editas un JSON y haces push.

**Contras y cómo se mitigan**
- `localStorage` puede borrarse si desinstalas la app o limpias el navegador. Solución: usa **Exportar copia** una vez por semana (el domingo).
- Para que GitHub Pages sea gratis, el repositorio debe ser público. El contenido es vocabulario, no datos sensibles, y tu progreso nunca sale del teléfono. Usa un *topic* de ntfy difícil de adivinar.
- El cron de GitHub puede demorarse entre 5 y 15 minutos.
- Si marcas en la app como "ya la sabía" una palabra que todavía no te llegó, la app la reemplaza al instante, pero la notificación sigue usando `known.txt`. Usa **Copiar conocidas** en Progreso y pega el resultado en `known.txt` para que ambas coincidan.

**Alternativas descartadas:** Notion o Sheets (sin repaso espaciado y con notificaciones pobres), Anki (excelente para tarjetas, pero sin plan diario ni checklist), Telegram bot (válido, pero requiere crear un bot; ntfy es más simple). **Plan B sin GitHub:** una alarma o recordatorio diario del teléfono a las 8:00 que te recuerde abrir la app. Pierdes las palabras dentro de la notificación, pero no necesitas nada más.

**Disparo opcional desde la Mac:** si quieres que la app se abra al encender la notebook, agrega la URL de la app en *Configuración del Sistema → General → Ítems de inicio*. Es un complemento, nunca un requisito.

---

## 2. Estructura del plan hasta Nueva York

### Fases

| Fase | Fechas | Foco | Práctica oral típica |
|---|---|---|---|
| **1. Base y adiós a las muletillas** | 8 dic → 10 ene (5 sem.) | Frases puente para reemplazar "eh / este / like", reacciones, respuestas cortas, conectores, phrasal verbs núcleo | Grabarte 2 min, contar muletillas, pausa en vez de "eh", self-talk |
| **2. Velocidad, shadowing e inglés informal** | 11 ene → 14 feb (5 sem.) | Ritmo, entonación, connected speech (gonna, wanna, lemme), registro informal de la calle | Shadowing de 10 min (incluye escenas de series en NY), drill 4-3-2, respuestas cortas, conversación de 15 min el sábado |
| **3. Marketing y clientes** | 15 feb → 21 mar (5 sem.) | Small talk de apertura, presentar resultados y métricas, recibir feedback, negociar alcance y presupuesto | Role-plays de reuniones con clientes y sesión con profesor o IA el sábado |
| **4. Modo Nueva York** | 22 mar → 6 abr (2 sem. y media) | Deli, bar, subway, Uber, networking, improvisación y repaso intensivo | Role-plays de situaciones de NYC y re-grabar el audio del día 1 |

### Día tipo (lunes a sábado, unos 70 min, divisibles en bloques)
1. **5 expresiones nuevas (15′):** escuchar 🔊, repetir cada ejemplo 3 veces y escribir 1 oración propia sobre tu trabajo.
2. **Gramática (10′):** un tema por semana, ordenado según tus fallos en el diagnóstico (ver abajo).
3. **Práctica oral (15′):** cambia según la fase y el día de la semana (ver `SPEAK` en `core.js`).
4. **Escucha (20′):** podcast o serie en inglés estadounidense. Anota 3 frases naturales.
5. **Repaso espaciado (10′):** tarjetas con intervalos de 1, 2, 4, 7, 15 y 30 días (sistema Leitner).

**Domingo:** repaso, un párrafo de 150 palabras con 8 expresiones de la semana y 30 a 45 min de escucha larga. **Días livianos:** 24, 25 y 31 de diciembre y 1 de enero (sólo vocabulario y repaso).

### Gramática semanal (según el diagnóstico: 21/40)
Resultados más débiles: condicionales 1/5, modales de deducción 1/3, used to 1/3, gerundio/infinitivo 2/4. Voz pasiva 2/2 (no se trabaja).

| Semana | Tema |
|---|---|
| 7 dic | Condicionales 1 y 2 |
| 14 dic | Condicional 3, mixtos y should've / could've / would've |
| 21 dic | Present perfect vs past simple |
| 28 dic | Contar historias en pasado |
| 4 ene | Modales de deducción |
| 11 ene | Futuro: planes, going to y will |
| 18 ene | Used to / be used to / get used to |
| 25 ene | Gerundio vs infinitivo |
| 1 feb | Auxiliares en conversación (So do I, question tags) |
| 8 feb | Preguntas indirectas |
| 15 feb | Reported speech |
| 22 feb | Perfect continuous y past perfect |
| 1 mar | Pronombres relativos: who, which, that |
| 8 mar | Artículos |
| 15 mar | Lenguaje diplomático con clientes |
| 22 mar | Repaso intensivo: condicionales y deducción |
| 29 mar | Repaso intensivo: todo lo que fallaste |
| 5 abr | Repaso final: preposiciones y contar tu viaje |

### Línea base hablada (8/12/2026, 4 audios, unos 7 minutos)
| Métrica | Hoy | Meta 10 ene | Meta 14 feb | Meta 21 mar | Meta viaje |
|---|---|---|---|---|---|
| Muletillas por minuto ("eh", "uh", "um") | 8,4 | 6 | 4 | 3 | menos de 3 |
| Palabras por minuto | unas 85 | 95 | 105 | 115 | 120 o más |

Patrones a corregir: el "eh" en castellano, repetir palabras al arrancar ("I, I, I"), pasar al presente al contar historias, "who" para cosas, pocas contracciones (suena formal), calcos del español ("at the first hour", "in the last weekend", "difficult to understand to") y "really, really" como único intensificador.

**Métrica clave de muletillas:** cada lunes te grabas 2 minutos y anotas cuántas muletillas usaste. La app grafica la tendencia en *Progreso*. Una meta razonable para el viaje es menos de 3 por minuto.

### Ejemplo: primera semana

**Martes 8/12, día 1: frases puente (en lugar de "eh…")**
| Expresión | Significado | Ejemplo |
|---|---|---|
| here's the thing | la cuestión es | *Here's the thing: we can launch Friday, but QA won't be done.* |
| off the top of my head | así de memoria | *Off the top of my head, I'd say around 200 users.* |
| bear with me | tenme paciencia un segundo | *Bear with me, I'm pulling up the numbers.* (bear = "bare") |
| the way I see it | a mi modo de ver | *The way I see it, we only have two real options.* |
| let me put it this way | déjame decirlo de otra forma | *Let me put it this way: if it breaks, we lose the client.* ("pudit") |

Práctica oral: "Pausa en vez de muletilla": responde 5 preguntas y, cuando dudes, haz silencio o usa una frase puente.

**Miércoles 9/12, día 2: conectores**
that being said · on top of that · which is why · the bottom line is · as far as I know
*"We're short on people, which is why I need your help."*

**Jueves 10/12, día 3: phrasal verbs de trabajo**
follow up (on) · run (sth) by (sb) · push back (on) · come up with · loop (sb) in
*"Let me run it by my manager before we commit."*

**Viernes 11/12, día 4: reuniones**
touch base · on the same page · a heads-up · circle back · get the ball rolling

**Sábado 12/12, día 5: casual**
I'm down · sounds like a plan · I could go either way · no rush · I'm all set

**Domingo 13/12: repaso semanal**, párrafo de 150 palabras y escucha larga.

El banco actual (`words.json`, 200 expresiones, de las que 19 se excluyen porque ya las usas) cubre hasta el **19 de enero**. Para todo el plan hacen falta unas 515. El resto del banco se va a generar a partir del diagnóstico (vocabulario, gramática y muestra hablada). Ver "Cómo seguir" en el README.

---

## 3. Modelo de datos

### Contenido (archivos estáticos, versionados en git)

```jsonc
// app/data/words.json — banco ordenado; el orden ES el plan
{ "id": "w001", "term": "here's the thing", "type": "frase puente",
  "es": "la cuestión es", "ex": "Here's the thing: …",
  "pron": "Acento en THING…", "tip": "Reemplaza el 'eh… bueno…'" }
```
`app/data/known.txt`: una expresión por línea. Se normaliza (minúsculas y sin paréntesis) y se excluye del plan.

### Estado del usuario (`localStorage["rtf.v1"]`)

```jsonc
{
  "version": 1,
  "userWords": {                // una entrada por expresión que ya "tocaste"
    "w001": { "status": "learning", "box": 2, "due": "2026-12-15", "seen": "2026-12-08" },
    "w014": { "status": "known", "preKnown": true }   // la sabías antes de que llegara: se salta
  },                            // status: learning | mastered (caja 6) | known
  "custom": [ { "id": "c1733…", "term": "bite the bullet", "es": "…", "ex": "…", "custom": true } ],
  "days": {
    "2026-12-08": {
      "words": ["w001","w002","w003","w004","w005"],   // congeladas al abrir el día
      "done": { "vocab": true, "speak": true, "listen": false, "review": true },
      "fillers": "14", "note": "Me trabé con 'bear with me'", "reviews": 12
    }
  }
}
```

Equivalente relacional, por si algún día lo migras a SQLite:

```sql
CREATE TABLE words      (id TEXT PRIMARY KEY, term TEXT, type TEXT, es TEXT, ex TEXT, pron TEXT, tip TEXT, custom INT);
CREATE TABLE user_words (word_id TEXT PRIMARY KEY REFERENCES words, status TEXT, box INT, due DATE, seen DATE, pre_known INT);
CREATE TABLE days       (date DATE PRIMARY KEY, note TEXT, fillers INT, reviews INT);
CREATE TABLE day_words  (date DATE, word_id TEXT, PRIMARY KEY (date, word_id));
CREATE TABLE day_tasks  (date DATE, task_id TEXT, done INT, PRIMARY KEY (date, task_id));
```

### Algoritmos
- **Asignación:** `cola = banco − conocidas`. El día N recibe `cola[N*5 … N*5+5]`, donde N cuenta sólo los días que no son domingo. Es determinista, así que la notificación y la app muestran lo mismo. Al abrir un día, sus palabras se congelan.
- **Repaso (Leitner):** "La sabía" pasa la tarjeta a la caja siguiente (intervalos de 1, 2, 4, 7, 15 y 30 días). Después de la caja 6 queda *dominada*. "Otra vez" la devuelve a la caja 0, vence mañana y además se repite al final de la sesión de hoy.
