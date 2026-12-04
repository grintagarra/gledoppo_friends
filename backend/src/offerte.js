import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';

const httpError = (status, message) => Object.assign(new Error(message), { status });

// «Chi offre…?» di ogni reparto (gli gnocchi, l'aperitivo, il panettone…): l'estrazione la fa il server, così il
// vincitore è lo stesso per tutti e finisce nel tabellone della home. Salvato in offerte.json:
//   { "<reparto>": { personId, name, at, by, giri } }   (giri = quante volte il reparto ha girato la ruota)
export class OfferteStore extends EventEmitter {
  constructor({ dataFile }) {
    super();
    this.file = path.join(path.dirname(dataFile), 'offerte.json');
    this.data = {};
  }

  async load() {
    try {
      this.data = JSON.parse(await fs.readFile(this.file, 'utf8'));
    } catch {
      this.data = {};
    }
  }

  list() {
    return this.data;
  }

  /**
   * Gira la ruota del reparto: sceglie a caso una persona del reparto.
   * Può girarla chi è del reparto (con il suo PIN) o un amministratore.
   */
  spin(dept, user, people) {
    if (!user.admin && user.dept !== dept) throw httpError(403, 'Puoi girare solo la ruota del tuo reparto');
    const team = people.filter((p) => p.dept === dept);
    if (dept === 'scorta' || !team.length) throw httpError(400, `Nessuna persona nel reparto «${dept}»`);
    const w = team[crypto.randomInt(0, team.length)];
    const prev = this.data[dept];
    this.data[dept] = { personId: w.id, name: w.name, at: new Date().toISOString(), by: user.name, giri: (prev?.giri ?? 0) + 1 };
    this.emit('change', this.data);
    this.save().catch(console.error);
    return this.data[dept];
  }

  /** azzera un reparto (o tutti): solo amministratori, dalla pagina /admin */
  reset(dept) {
    if (dept) delete this.data[dept];
    else this.data = {};
    this.emit('change', this.data);
    this.save().catch(console.error);
    return this.data;
  }

  async save() {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    await fs.writeFile(this.file, JSON.stringify(this.data, null, 2));
  }
}
