import crypto from 'node:crypto';
import path from 'node:path';
import { readJsonSync, writeJsonSync } from './files.js';

// Accesso con PIN personale: ogni persona dell'albero ha un PIN unico; dal PIN si sa chi è e di che reparto.
// - chiunque abbia un PIN apre la pagina del proprio reparto (dal QR code) e comanda SOLO la propria luce;
// - ADMINS (per nome) comandano tutte le luci, il pannello luci, la pagina /admin e i PIN.
// Nel file c'è solo un'impronta del PIN (HMAC con un segreto), non il PIN:
//   { "secret": "...", "pins": { "<impronta>": <id persona> } }
// PIN si impostano con:  docker compose exec backend node src/pin.js --tutti
export const ADMINS = ['Jessica', 'Giuseppe B.', 'Macwell', 'Victor'];

const TOKEN_DAYS = 30;
const MAX_FAILS = 5;            // PIN sbagliati per indirizzo IP…
const LOCK_MS = 5 * 60 * 1000;  // …prima di 5 minuti di blocco
const PIN = /^\d{4}$/;

const httpError = (status, message) => Object.assign(new Error(message), { status });

export class Auth {
  /** store: per sapere nome e reparto (sempre aggiornati) della persona del PIN */
  constructor({ dataFile }, store) {
    this.file = path.join(path.dirname(dataFile), 'pin.json');
    this.store = store;
    this.fails = new Map(); // ip -> { n, until }
    this.data = this.read();
  }

  read() {
    // primo avvio: file creato sotto; file rovinato: errore (non si rigenera il segreto sopra i PIN veri)
    let data = readJsonSync(this.file, {});
    this.fresh = !data.secret; // primo avvio: server.js carica i PIN di partenza (seed.js)
    if (!data.secret || !data.pins) {
      data = { secret: data.secret ?? crypto.randomBytes(32).toString('hex'), pins: data.pins ?? {} };
      this.write(data);
    }
    return data;
  }

  /** rilegge il file: un PIN appena impostato con pin.js vale subito */
  reload() {
    try {
      const data = readJsonSync(this.file, null);
      if (data?.secret && data.pins) this.data = data;
    } catch {
      /* resta quello in memoria */
    }
  }

  write(data) {
    writeJsonSync(this.file, data, { mode: 0o600 });
  }

  digest(pin) {
    return crypto.createHmac('sha256', this.data.secret).update(`pin:${pin}`).digest('hex');
  }

  /** id delle persone che hanno un PIN */
  withPin() {
    return new Set(Object.values(this.data.pins));
  }

  /** Imposta (o cambia) il PIN di una persona; il PIN vecchio smette di valere. Restituisce il PIN. */
  setPin(id, pin) {
    const taken = (p) => this.data.pins[this.digest(p)] !== undefined && this.data.pins[this.digest(p)] !== id;
    if (pin === undefined) {
      do pin = String(crypto.randomInt(1000, 10000));
      while (taken(pin));
    }
    if (!PIN.test(pin)) throw new Error('Il PIN deve avere 4 cifre');
    if (taken(pin)) throw new Error('PIN già usato da un’altra persona');
    for (const [d, owner] of Object.entries(this.data.pins)) if (owner === id) delete this.data.pins[d];
    this.data.pins[this.digest(pin)] = id;
    this.write(this.data);
    return pin;
  }

  /** chi è (dati presi dallo stato attuale), o null */
  user(id) {
    const p = this.store.get().people.find((x) => x.id === id);
    return p ? { id: p.id, name: p.name, dept: p.dept, admin: ADMINS.includes(p.name) } : null;
  }

  sign(payload) {
    return crypto.createHmac('sha256', this.data.secret).update(payload).digest('base64url');
  }

  login(pin, ip) {
    const f = this.fails.get(ip) ?? { n: 0, until: 0 };
    if (f.until > Date.now()) throw httpError(429, 'Troppi tentativi: riprova tra qualche minuto');
    this.reload();
    const d = typeof pin === 'string' && PIN.test(pin) ? this.digest(pin) : null;
    const user = d && this.data.pins[d] !== undefined ? this.user(this.data.pins[d]) : null;
    if (!user) {
      const n = f.n + 1;
      this.fails.set(ip, n >= MAX_FAILS ? { n: 0, until: Date.now() + LOCK_MS } : { n, until: 0 });
      throw httpError(401, 'PIN non valido');
    }
    this.fails.delete(ip);
    const exp = Date.now() + TOKEN_DAYS * 864e5;
    // v: pezzo dell'impronta del PIN, così cambiando il PIN le sessioni vecchie decadono
    const payload = Buffer.from(JSON.stringify({ id: user.id, v: d.slice(0, 12), exp })).toString('base64url');
    return { token: `${payload}.${this.sign(payload)}`, exp, ...user };
  }

  /** persona del token se valido, altrimenti null */
  verify(token) {
    const [payload, sig] = String(token ?? '').split('.');
    if (!payload || !sig) return null;
    const a = Buffer.from(sig), b = Buffer.from(this.sign(payload));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const { id, v, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
      if (!(exp > Date.now())) return null;
      this.reload();
      const current = Object.entries(this.data.pins).find(([, owner]) => owner === id)?.[0];
      return current?.startsWith(v) ? this.user(id) : null;
    } catch {
      return null;
    }
  }

  /** può comandare la luce di questa persona? (la propria, o tutte se amministratore) */
  canEdit(user, personId) {
    return user.admin || user.id === personId;
  }

  /** middleware Express: serve un PIN valido */
  required = (req, _res, next) => {
    const user = this.verify(req.get('authorization')?.replace(/^Bearer /i, ''));
    if (!user) return next(httpError(401, 'Serve il PIN'));
    req.user = user;
    next();
  };

  /** middleware Express: solo amministratori */
  admin = (req, res, next) =>
    this.required(req, res, (err) => next(err ?? (req.user.admin ? undefined : httpError(403, 'Riservato a chi gestisce le luci'))));
}
