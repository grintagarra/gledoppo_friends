import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

// Salvataggi sicuri dei file JSON in /app/data.
// Si scrive prima un file temporaneo nella stessa cartella e poi lo si mette al posto del vecchio (rename, atomico):
// se il backend si ferma a metà (riavvio, blackout) resta il file vecchio intero, mai uno scritto a metà.

// nome temporaneo sempre diverso (anche con due salvataggi nello stesso millisecondo)
let seq = 0;
const tmpName = (file) => `${file}.${process.pid}.${Date.now()}.${seq++}.tmp`;

// salvataggi dello stesso file in fila: finisce sempre per ultimo il più recente
const queues = new Map();

export function writeJson(file, data, opts = {}) {
  const text = JSON.stringify(data, null, 2); // fotografia dei dati adesso, non quando tocca a lui
  const run = (queues.get(file) ?? Promise.resolve()).catch(() => {}).then(() => writeNow(file, text, opts));
  queues.set(file, run);
  run.finally(() => queues.get(file) === run && queues.delete(file)).catch(() => {});
  return run;
}

async function writeNow(file, text, { mode } = {}) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = tmpName(file);
  const fh = await fsp.open(tmp, 'w', mode);
  try {
    await fh.writeFile(text);
    await fh.sync();
  } finally {
    await fh.close();
  }
  await fsp.rename(tmp, file);
}

export function writeJsonSync(file, data, { mode } = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = tmpName(file);
  const fd = fs.openSync(tmp, 'w', mode);
  try {
    fs.writeFileSync(fd, JSON.stringify(data, null, 2));
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
}

/**
 * Legge un file JSON. Se non esiste restituisce `fallback` (primo avvio).
 * Se esiste ma è rovinato NON fa finta di niente: lancia un errore, così il backend non parte
 * e non salva dati vuoti sopra quelli veri (meglio fermarsi che perdere nomi, reparti e PIN).
 */
export async function readJson(file, fallback) {
  let raw;
  try {
    raw = await fsp.readFile(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
  return parse(file, raw);
}

export function readJsonSync(file, fallback) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
  return parse(file, raw);
}

function parse(file, raw) {
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`${file} è rovinato (${err.message}): il backend non parte per non sovrascriverlo. ` +
      `Ripristinalo da una copia (.bak*) o correggilo a mano.`);
  }
}
