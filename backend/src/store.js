import { EventEmitter } from 'node:events';
import { readJson, writeJson } from './files.js';

const PALETTE = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#ff9f0a', '#bf5af2', '#ffffff'];
const HEX = /^#[0-9a-fA-F]{6}$/;
// fx 0 = "Solid": ogni persona ha il suo colore. sx/ix = velocità/intensità, pal = palette WLED
const DEFAULT_EFFECT = { fx: 0, sx: 128, ix: 128, pal: 0 };
// Reparti (slug delle rotte del frontend) + 'scorta': le luci non assegnate a nessuna persona (non è un reparto, non ha pagina).
export const DEPARTMENTS = ['it', 'mkt-qa', 'area-tecnica', 'gare', 'amministrazione', 'owner', 'scorta'];
const DEFAULT_DEPT = 'scorta';
// Avatar natalizi: personaggio + accessorio (disegnati dal frontend)
export const AVATAR_KINDS = ['donna', 'uomo', 'elfo', 'renna', 'pupazzo', 'omino', 'pinguino', 'orso', 'babbo', 'stella'];
export const AVATAR_ACCESSORIES = ['', 'occhiali', 'casco', 'corona', 'sciarpa'];
/** tratti facoltativi degli avatar «donna»/«uomo» */
export const AVATAR_TRAITS = { skin: ['chiara', 'mulatta'], hair: ['castani', 'biondi', 'neri'], eyes: ['scuri', 'verdi', 'azzurri'] };
const DEFAULT_AVATAR = { kind: 'stella', acc: '' };

export function seedState(ledCount) {
  return {
    brightness: 128,
    effect: { ...DEFAULT_EFFECT },
    people: Array.from({ length: ledCount }, (_, i) => ({
      id: i + 1,
      name: `Persona ${i + 1}`,
      led: i,
      color: PALETTE[i % PALETTE.length],
      on: false,
      dept: DEFAULT_DEPT,
      desc: '',
      avatar: { ...DEFAULT_AVATAR },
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

  /** Primo avvio (file assente): valori iniziali. File rovinato: errore, il backend non parte (vedi files.js). */
  async load() {
    const saved = await readJson(this.dataFile, null);
    if (!saved) {
      console.log('[store] nessuno stato salvato, uso i valori iniziali');
      this.fresh = true; // primo avvio: server.js carica le persone di partenza (seed.js)
      await this.save();
      return;
    }
    if (!Array.isArray(saved.people)) throw new Error(`${this.dataFile}: manca l'elenco delle persone, il backend non parte`);
    this.state = saved;
    console.log(`[store] stato caricato da ${this.dataFile}`);
    this.state.effect = { ...DEFAULT_EFFECT, ...this.state.effect };
    this.state.people.forEach((p) => {
      p.dept ??= DEFAULT_DEPT;
      p.desc ??= '';
      p.avatar ??= { ...DEFAULT_AVATAR };
    });
    this.fitToLedCount();
  }

  /** Se LED_COUNT è cambiato rispetto allo stato salvato, tolgo i LED in più e aggiungo quelli mancanti. */
  fitToLedCount() {
    const people = this.state.people.filter((p) => p.led < this.ledCount);
    const used = new Set(people.map((p) => p.led));
    let nextId = Math.max(0, ...people.map((p) => p.id)) + 1;
    for (const seed of seedState(this.ledCount).people) {
      if (!used.has(seed.led)) people.push({ ...seed, id: nextId++ });
    }
    if (people.length !== this.state.people.length) {
      console.log(`[store] persone adeguate da ${this.state.people.length} a ${people.length} (LED_COUNT=${this.ledCount})`);
      this.state.people = people;
      this.save().catch(console.error);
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
    if (patch.dept !== undefined) {
      if (!DEPARTMENTS.includes(patch.dept)) throw httpError(400, `Reparto non valido (${DEPARTMENTS.join(', ')})`);
      p.dept = patch.dept;
    }
    if (patch.desc !== undefined) {
      if (typeof patch.desc !== 'string' || patch.desc.length > 200) throw httpError(400, 'Descrizione non valida (max 200 caratteri)');
      p.desc = patch.desc.trim();
    }
    if (patch.avatar !== undefined) {
      const { kind, acc = '', ...traits } = patch.avatar ?? {};
      if (!AVATAR_KINDS.includes(kind) || !AVATAR_ACCESSORIES.includes(acc))
        throw httpError(400, `Avatar non valido (personaggi: ${AVATAR_KINDS.join(', ')})`);
      const avatar = { kind, acc };
      if (traits.beard !== undefined) {
        if (typeof traits.beard !== 'boolean') throw httpError(400, 'Avatar non valido (beard: true/false)');
        if (traits.beard) avatar.beard = true;
      }
      for (const [k, allowed] of Object.entries(AVATAR_TRAITS)) {
        if (traits[k] === undefined) continue;
        if (!allowed.includes(traits[k])) throw httpError(400, `Avatar non valido (${k}: ${allowed.join(', ')})`);
        avatar[k] = traits[k];
      }
      p.avatar = avatar;
    }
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

  /** Accende/spegne tutti; con `color` assegna anche lo stesso colore a tutti. */
  setAll(on, color) {
    if (color !== undefined && !HEX.test(color)) throw httpError(400, 'Colore non valido (#RRGGBB)');
    this.state.people.forEach((p) => {
      p.on = Boolean(on);
      if (color) p.color = color.toLowerCase();
    });
    this.changed();
  }

  setEffect(patch) {
    const next = { ...this.state.effect };
    for (const key of ['fx', 'sx', 'ix', 'pal']) {
      if (patch[key] === undefined) continue;
      const v = Number(patch[key]);
      if (!Number.isInteger(v) || v < 0 || v > 255) throw httpError(400, `${key} deve essere tra 0 e 255`);
      next[key] = v;
    }
    this.state.effect = next;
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
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.save().catch(console.error);
    }, 500);
  }

  async save() {
    await writeJson(this.dataFile, this.state);
  }

  /** salva subito un salvataggio in attesa (chiusura del backend) */
  async flush() {
    if (!this.saveTimer) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    await this.save();
  }
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
