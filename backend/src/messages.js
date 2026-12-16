import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { readJson, writeJson } from './files.js';
import { grinchify } from './profanity.js';

const MAX_KEPT = 50;      // tengo solo gli ultimi messaggi
const MAX_TEXT = 140;
const MAX_AUTHOR = 30;
const MAX_COMMENTS = 30;  // commenti (vagoncini) per messaggio
/** foto del messaggio (la «cartolina» del vagone): il browser la rimpicciolisce prima, qui si controlla e basta */
const MAX_PHOTO_BYTES = 600 * 1024;
const PHOTO_TYPES = { jpeg: 'jpg', png: 'png', webp: 'webp' };
/** nomi dei file delle foto: «<id messaggio>-<istante>.<ext>», niente altro (così non si esce dalla cartella) */
export const PHOTO_NAME = /^\d+-\d+\.(jpg|png|webp)$/;
/** le 4 reazioni del trenino: ❤️ Mi piace, 😂 Che ridere, 🎄 Auguri, 👎 Non mi piace */
export const REACTIONS = ['cuore', 'ridere', 'auguri', 'giu'];

// Bacheca dei messaggi lasciati dalla home: salvata in un file a parte rispetto allo stato delle luci
export class MessageStore extends EventEmitter {
  constructor({ dataFile }) {
    super();
    this.file = path.join(path.dirname(dataFile), 'messages.json');
    /** cartella delle foto dei messaggi (stesso volume dei dati) */
    this.photoDir = path.join(path.dirname(dataFile), 'foto');
    this.messages = [];
    this.nextId = 1;
  }

  async load() {
    this.messages = await readJson(this.file, []);
    this.nextId = Math.max(0, ...this.messages.map((m) => m.id)) + 1;
  }

  /** i messaggi come si mostrano: con una parolaccia tutto il messaggio è coperto di # e l'autore è un Grinch.
   *  I nuovi si salvano già coperti e con grinch:true: quel flag va tenuto (rifare grinchify sul testo già
   *  pieno di # non troverebbe più nulla). I messaggi scritti prima del filtro, invece, si coprono qui. */
  list() {
    return this.messages.map((m) => {
      const g = grinchify(m.text);
      return {
        ...m,
        text: g.text,
        grinch: m.grinch || g.grinch,
        photo: m.photo ? `/api/foto/${m.photo}` : undefined,
        comments: m.comments ?? [],
        // per ogni reazione gli id di chi l'ha messa (una sola reazione a testa per messaggio)
        reactions: Object.fromEntries(REACTIONS.map((k) => [k, Object.keys(m.reactions ?? {}).filter((id) => m.reactions[id] === k).map(Number)])),
      };
    });
  }

  /** Commento a un messaggio: diventa un vagoncino agganciato dietro al suo. Parolacce coperte come nei messaggi. */
  comment(messageId, { author, text } = {}) {
    const m = this.find(messageId);
    const t = clean(text);
    if (!t || t.length > MAX_TEXT) throw httpError(400, `Commento non valido (1-${MAX_TEXT} caratteri)`);
    const comments = m.comments ?? [];
    if (comments.length >= MAX_COMMENTS) throw httpError(400, `Questo messaggio ha già ${MAX_COMMENTS} commenti`);
    const c = { id: Math.max(0, ...comments.map((x) => x.id)) + 1, author: clean(author).slice(0, MAX_AUTHOR) || 'Anonimo', ...grinchify(t), at: new Date().toISOString() };
    this.replace(m, { ...m, comments: [...comments, c] });
    return c;
  }

  /** Reazione di una persona a un messaggio: una sola a testa; null (o la stessa di prima, dal client) la toglie */
  react(messageId, personId, kind = null) {
    const m = this.find(messageId);
    if (kind !== null && !REACTIONS.includes(kind)) throw httpError(400, `Reazione non valida (${REACTIONS.join(', ')})`);
    const reactions = { ...(m.reactions ?? {}) };
    if (kind) reactions[personId] = kind;
    else delete reactions[personId];
    this.replace(m, { ...m, reactions });
    return this.list().find((x) => x.id === m.id);
  }

  find(id) {
    const m = this.messages.find((x) => x.id === Number(id));
    if (!m) throw httpError(404, 'Messaggio non trovato');
    return m;
  }

  replace(old, next) {
    this.messages = this.messages.map((x) => (x === old ? next : x));
    this.emit('change', this.list());
    this.save().catch(console.error);
  }

  add({ author, text, photo } = {}) {
    const t = clean(text);
    const a = clean(author);
    if (!t || t.length > MAX_TEXT) throw httpError(400, `Messaggio non valido (1-${MAX_TEXT} caratteri)`);
    if (a.length > MAX_AUTHOR) throw httpError(400, `Nome troppo lungo (max ${MAX_AUTHOR} caratteri)`);
    // con una parolaccia il messaggio si salva già tutto coperto di # e marcato «grinch»
    const img = photo ? decodePhoto(photo) : null; // prima i controlli, poi l'id: una foto sbagliata non consuma numeri
    const msg = { id: this.nextId++, author: a || 'Anonimo', ...grinchify(t), at: new Date().toISOString() };
    if (img) {
      const name = `${msg.id}-${Date.now()}.${img.ext}`;
      fs.mkdirSync(this.photoDir, { recursive: true });
      fs.writeFileSync(path.join(this.photoDir, name), img.bytes);
      msg.photo = name;
    }
    this.messages = [...this.messages, msg].slice(-MAX_KEPT);
    this.emit('change', this.list());
    this.save().catch(console.error);
    return this.list().find((x) => x.id === msg.id);
  }

  /** Azzera la bacheca (solo amministratori). Prima tiene una copia in messages.json.bak; restituisce quanti erano. */
  async clear() {
    const n = this.messages.length;
    if (n) await writeJson(`${this.file}.bak`, this.messages);
    this.messages = [];
    await this.save();
    this.emit('change', this.list());
    return { cleared: n };
  }

  async save() {
    await writeJson(this.file, this.messages);
  }
}

/** «data:image/jpeg;base64,…» → byte veri, solo se sono davvero un JPEG, PNG o WebP e non troppo grandi */
function decodePhoto(dataUrl) {
  const m = typeof dataUrl === 'string' && /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m) throw httpError(400, 'Foto non valida: serve un\'immagine JPG, PNG o WebP');
  const bytes = Buffer.from(m[2], 'base64');
  if (bytes.length > MAX_PHOTO_BYTES) throw httpError(400, `Foto troppo grande (massimo ${MAX_PHOTO_BYTES / 1024} KB)`);
  const magic = {
    jpeg: bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    png: bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    webp: bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP',
  }[m[1]];
  if (!magic) throw httpError(400, 'Foto non valida: il file non è un\'immagine');
  return { bytes, ext: PHOTO_TYPES[m[1]] };
}

function clean(s) {
  return typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '';
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
