// Genera los audios de pronunciación (mp3) con la voz Samantha de macOS. Sólo crea los que faltan.
// Uso: node scripts/build-audio.mjs   (requiere macOS + ffmpeg)
import { readFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as C from '../app/js/core.js';

const root = new URL('../app/', import.meta.url).pathname;
const out = join(root, 'audio');
mkdirSync(out, { recursive: true });
const words = JSON.parse(readFileSync(join(root, 'data/words.json'), 'utf8'));
const texts = new Set();
for (const w of words) [w.term, w.en, w.ex, ...(w.more || [])].filter(Boolean).forEach((t) => texts.add(C.speakText(t)));
C.grammarTexts().forEach((t) => texts.add(C.speakText(t)));

let made = 0;
for (const t of texts) {
  const file = join(out, C.audioKey(t) + '.mp3');
  if (existsSync(file)) continue;
  const aiff = join(tmpdir(), 'rtf-' + C.audioKey(t) + '.aiff');
  // "/" se lee mal ("slash"): se reemplaza por una pausa corta
  execFileSync('say', ['-v', 'Samantha', '-r', '175', '-o', aiff, t.replace(/\s\/\s/g, ', ')]);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', aiff, '-ac', '1', '-ar', '22050', '-b:a', '40k', file]);
  unlinkSync(aiff);
  made++;
}
console.log(`Audios: ${texts.size} en total, ${made} nuevos.`);
