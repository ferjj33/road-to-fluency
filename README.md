# Road to Fluency

App personal para llegar al viaje a Nueva York (7 de abril de 2027) con inglés conversacional natural. El plan completo, la arquitectura y el modelo de datos están en **[PLAN.md](PLAN.md)**.

```
app/                  ← la app (esto se publica)
  index.html, styles.css, sw.js, manifest.json, icons/
  js/core.js          ← fases, tareas, asignación de palabras (lo comparten app y notificador)
  js/app.js           ← interfaz: Hoy · Plan · Palabras · Progreso
  data/words.json     ← banco de expresiones (el orden es el plan)
  data/known.txt      ← lo que ya sabes (se excluye)
scripts/notify.mjs    ← arma y envía la notificación de las 8:00
.github/workflows/    ← publicación en GitHub Pages + cron diario
```

## Probar en la computadora

```bash
node scripts/serve.mjs
```
Abre http://localhost:8000. Para ver la notificación de cualquier día sin enviarla:
```bash
DRY_RUN=1 DATE=2026-12-09 node scripts/notify.mjs
```

## Ponerla en el celular (unos 15 minutos, una sola vez)

1. **Edita `app/data/known.txt`** con las palabras que ya conoces.
2. **Crea un repositorio público en GitHub** (ej. `road-to-fluency`) y sube esta carpeta:
   ```bash
   git init && git add . && git commit -m "Road to Fluency" && git branch -M main
   ```
   ```bash
   git remote add origin https://github.com/TU_USUARIO/road-to-fluency.git && git push -u origin main
   ```
3. En GitHub: **Settings → Pages → Source: GitHub Actions**. Luego **Actions → "Publicar app" → Run workflow**. Tu app queda en `https://TU_USUARIO.github.io/road-to-fluency/`.
4. **Instálala:** abre esa URL en el celular y elige Compartir → *Agregar a inicio* (iPhone, desde Safari) o el menú ⋮ → *Instalar app* (Android, desde Chrome).
5. **Notificaciones:**
   - Instala **ntfy** (App Store o Google Play) y suscríbete a un *topic* inventado y difícil de adivinar, por ejemplo `rtf-fer-8k2q9x`.
   - En GitHub: **Settings → Secrets and variables → Actions**:
     - *Secret* `NTFY_TOPIC` = tu topic.
     - *Variable* `APP_URL` = la URL de tu app (al tocar la notificación se abre el día correspondiente).
   - Prueba: **Actions → "Notificación diaria" → Run workflow**.
   - La hora está en `.github/workflows/daily.yml` (`0 11 * * *` en UTC, que son las 8:00 en Argentina). Ajústala si vives en otra zona horaria y cambia también `TZ_NAME`.

## Uso diario
- **Hoy:** tareas con checklist, las 5 expresiones (🔊 pronunciación en inglés de EE. UU.), repaso de tarjetas, contador de muletillas y notas.
- **Plan:** los 120 días por fase. Toca uno para abrirlo.
- **Palabras:** busca, filtra, marca "ya la sabía" o agrega tus propias frases (entran directo al repaso).
- **Progreso:** racha, calendario, tendencia de muletillas y copia de seguridad (exporta los domingos).

## Cómo seguir: más vocabulario
El banco trae 100 expresiones (alcanzan hasta el 30 de diciembre). Para agregar más, pide el siguiente lote, por ejemplo: *"Genera los ítems w101–w200 para words.json, fase 1-2, con el mismo formato, excluyendo known.txt"*. Pégalos al final de `app/data/words.json` y haz push. La app y la notificación toman el nuevo lote solas.
