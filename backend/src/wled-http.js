import { EventEmitter } from 'node:events';
import { buildWledPayload } from './payload.js';

// Elenco minimo usato se la centralina non risponde (id = numero effetto WLED)
const FALLBACK_EFFECTS = ['Solid', 'Blink', 'Breathe', 'Wipe', 'Wipe Random', 'Random Colors', 'Sweep', 'Dynamic', 'Colorloop', 'Rainbow'];
const FALLBACK_PALETTES = ['Default'];

/**
 * Collegamento diretto al Gledopto (firmware WLED) via API JSON HTTP, senza broker MQTT.
 * - invia lo stato con  POST <url>/json/state
 * - controlla ogni 5 s  GET  <url>/json/info  per sapere se la centralina è raggiungibile
 */
export class WledHttp extends EventEmitter {
  constructor({ wledHttp }) {
    super();
    this.url = wledHttp.replace(/\/+$/, '');
    this.deviceOnline = false;
    this.pending = null;
    this.timer = null;
    this.lists = null;
  }

  connect() {
    const check = async () => {
      const wasOnline = this.deviceOnline;
      try {
        await this.request('/json/info');
        this.setOnline(true);
        // quando la centralina torna raggiungibile le rimando lo stato attuale
        if (!wasOnline && this.lastState) this.publish(this.lastState);
      } catch {
        this.setOnline(false);
      }
    };
    check();
    this.checker = setInterval(check, 5000);
  }

  /** chiusura del backend: ferma il controllo periodico */
  close() {
    clearInterval(this.checker);
    clearTimeout(this.timer);
  }

  status() {
    return { mode: 'http', link: this.deviceOnline, device: this.deviceOnline, target: this.url };
  }

  setOnline(online) {
    if (online === this.deviceOnline) return;
    this.deviceOnline = online;
    console.log(`[wled] ${this.url} ${online ? 'raggiungibile' : 'non raggiungibile'}`);
    this.emit('status', this.status());
  }

  /** Accorpa gli aggiornamenti ravvicinati (es. color picker) in un solo messaggio. */
  publish(state) {
    this.lastState = state;
    this.pending = state;
    if (this.timer) return;
    this.timer = setTimeout(async () => {
      this.timer = null;
      const state = this.pending;
      this.pending = null;
      if (!state) return;
      try {
        await this.request('/json/state', { method: 'POST', body: JSON.stringify(buildWledPayload(state)) });
        this.setOnline(true);
      } catch (err) {
        console.error('[wled]', err.message);
        this.setOnline(false);
      }
    }, 80);
  }

  /** Nomi di effetti e palette letti dalla centralina (in cache dopo la prima lettura riuscita). */
  async effectLists() {
    if (this.lists) return this.lists;
    try {
      const [effects, palettes] = await Promise.all([this.request('/json/effects'), this.request('/json/palettes')]);
      this.lists = { effects, palettes };
      return this.lists;
    } catch {
      return { effects: FALLBACK_EFFECTS, palettes: FALLBACK_PALETTES };
    }
  }

  async request(path, init = {}) {
    const res = await fetch(this.url + path, {
      ...init,
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} da ${path}`);
    return res.json();
  }
}
