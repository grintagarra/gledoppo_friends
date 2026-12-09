import { EventEmitter } from 'node:events';
import path from 'node:path';
import { readJson, writeJson } from './files.js';
import { grinchify } from './profanity.js';

const MAX_KEPT = 50;      // tengo solo gli ultimi messaggi
const MAX_TEXT = 140;
const MAX_AUTHOR = 30;

// Bacheca dei messaggi lasciati dalla home: salvata in un file a parte rispetto allo stato delle luci
export class MessageStore extends EventEmitter {
  constructor({ dataFile }) {
    super();
    this.file = path.join(path.dirname(dataFile), 'messages.json');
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
      return { ...m, text: g.text, grinch: m.grinch || g.grinch };
    });
  }

  add({ author, text } = {}) {
    const t = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
    const a = typeof author === 'string' ? author.replace(/\s+/g, ' ').trim() : '';
    if (!t || t.length > MAX_TEXT) throw httpError(400, `Messaggio non valido (1-${MAX_TEXT} caratteri)`);
    if (a.length > MAX_AUTHOR) throw httpError(400, `Nome troppo lungo (max ${MAX_AUTHOR} caratteri)`);
    // con una parolaccia il messaggio si salva già tutto coperto di # e marcato «grinch»
    const msg = { id: this.nextId++, author: a || 'Anonimo', ...grinchify(t), at: new Date().toISOString() };
    this.messages = [...this.messages, msg].slice(-MAX_KEPT);
    this.emit('change', this.list());
    this.save().catch(console.error);
    return msg;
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

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
