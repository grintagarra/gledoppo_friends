import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';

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
    try {
      this.messages = JSON.parse(await fs.readFile(this.file, 'utf8'));
      this.nextId = Math.max(0, ...this.messages.map((m) => m.id)) + 1;
    } catch {
      this.messages = [];
    }
  }

  list() {
    return this.messages;
  }

  add({ author, text } = {}) {
    const t = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
    const a = typeof author === 'string' ? author.replace(/\s+/g, ' ').trim() : '';
    if (!t || t.length > MAX_TEXT) throw httpError(400, `Messaggio non valido (1-${MAX_TEXT} caratteri)`);
    if (a.length > MAX_AUTHOR) throw httpError(400, `Nome troppo lungo (max ${MAX_AUTHOR} caratteri)`);
    const msg = { id: this.nextId++, author: a || 'Anonimo', text: t, at: new Date().toISOString() };
    this.messages = [...this.messages, msg].slice(-MAX_KEPT);
    this.emit('change', this.messages);
    this.save().catch(console.error);
    return msg;
  }

  async save() {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    await fs.writeFile(this.file, JSON.stringify(this.messages, null, 2));
  }
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
