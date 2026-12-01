import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';

const PALETTE = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#ff9f0a', '#bf5af2', '#ffffff'];
const HEX = /^#[0-9a-fA-F]{6}$/;

export function seedState(ledCount) {
  return {
    brightness: 128,
    people: Array.from({ length: ledCount }, (_, i) => ({
      id: i + 1,
      name: `Persona ${i + 1}`,
      led: i,
      color: PALETTE[i % PALETTE.length],
      on: false,
    })),
  };
}

export class Store extends EventEmitter {
  constructor({ dataFile, ledCount }) {
    super();
    this.dataFile = dataFile;
    this.ledCount = ledCount;
    this.state = seedState(ledCount);
    this.saveTimer = null;
  }

  async load() {
    try {
      const raw = await fs.readFile(this.dataFile, 'utf8');
      this.state = JSON.parse(raw);
      console.log(`[store] stato caricato da ${this.dataFile}`);
    } catch {
      console.log('[store] nessuno stato salvato, uso i valori iniziali');
      await this.save();
    }
  }

  get() {
    return this.state;
  }

  find(id) {
    const p = this.state.people.find((x) => x.id === id);
    if (!p) throw httpError(404, `Persona ${id} non trovata`);
    return p;
  }

  updatePerson(id, patch) {
    const p = this.find(id);
    if (patch.name !== undefined) {
      if (typeof patch.name !== 'string' || !patch.name.trim() || patch.name.length > 40)
        throw httpError(400, 'Nome non valido');
      p.name = patch.name.trim();
    }
    if (patch.color !== undefined) {
      if (!HEX.test(patch.color)) throw httpError(400, 'Colore non valido (#RRGGBB)');
      p.color = patch.color.toLowerCase();
    }
    if (patch.on !== undefined) p.on = Boolean(patch.on);
    if (patch.led !== undefined) {
      const led = Number(patch.led);
      if (!Number.isInteger(led) || led < 0 || led >= this.ledCount)
        throw httpError(400, `LED deve essere tra 0 e ${this.ledCount - 1}`);
      // se il LED è già di qualcun altro, scambio
      const other = this.state.people.find((x) => x.led === led && x.id !== id);
      if (other) other.led = p.led;
      p.led = led;
    }
    this.changed();
    return p;
  }

  toggle(id) {
    const p = this.find(id);
    p.on = !p.on;
    this.changed();
    return p;
  }

  setAll(on) {
    this.state.people.forEach((p) => (p.on = Boolean(on)));
    this.changed();
  }

  setBrightness(value) {
    const v = Number(value);
    if (!Number.isInteger(v) || v < 1 || v > 255) throw httpError(400, 'Luminosità 1-255');
    this.state.brightness = v;
    this.changed();
  }

  changed() {
    this.emit('change', this.state);
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.save().catch(console.error), 500);
  }

  async save() {
    await fs.mkdir(path.dirname(this.dataFile), { recursive: true });
    await fs.writeFile(this.dataFile, JSON.stringify(this.state, null, 2));
  }
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
