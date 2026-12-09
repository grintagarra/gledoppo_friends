import { EventEmitter } from 'node:events';
import mqtt from 'mqtt';
import { buildWledPayload } from './payload.js';

/**
 * Gestisce il collegamento MQTT verso il Gledopto con firmware WLED.
 * - pubblica lo stato su  <topic>/api
 * - ascolta              <topic>/status  ("online"/"offline", LWT di WLED)
 */
export class Wled extends EventEmitter {
  constructor({ mqttUrl, mqttUser, mqttPass, wledTopic }) {
    super();
    this.url = mqttUrl;
    this.opts = { username: mqttUser, password: mqttPass, reconnectPeriod: 2000 };
    this.topic = wledTopic;
    this.mqttConnected = false;
    this.deviceOnline = false;
    this.pending = null;
    this.lastState = null;
    this.timer = null;
  }

  /** chiusura del backend: chiude il collegamento al broker */
  close() {
    clearTimeout(this.timer);
    this.client?.end(true);
  }

  connect() {
    this.client = mqtt.connect(this.url, this.opts);

    this.client.on('connect', () => {
      console.log(`[mqtt] connesso a ${this.url}`);
      this.mqttConnected = true;
      this.client.subscribe(`${this.topic}/status`);
      this.emitStatus();
    });
    this.client.on('close', () => {
      if (this.mqttConnected) console.log('[mqtt] disconnesso');
      this.mqttConnected = false;
      this.emitStatus();
    });
    this.client.on('error', (err) => console.error('[mqtt]', err.message));

    this.client.on('message', (topic, buf) => {
      if (topic === `${this.topic}/status`) {
        this.deviceOnline = buf.toString() === 'online';
        console.log(`[wled] dispositivo ${this.deviceOnline ? 'online' : 'offline'}`);
        // quando la centralina si riaccende le rimando lo stato attuale
        if (this.deviceOnline && this.lastState) this.publish(this.lastState);
        this.emitStatus();
      }
    });
  }

  status() {
    return { mode: 'mqtt', link: this.mqttConnected, device: this.deviceOnline, target: this.topic };
  }

  /** Via MQTT non si possono leggere i nomi degli effetti: elenco base. */
  async effectLists() {
    return { effects: ['Solid', 'Blink', 'Breathe', 'Wipe', 'Wipe Random', 'Random Colors', 'Sweep', 'Dynamic', 'Colorloop', 'Rainbow'], palettes: ['Default'] };
  }

  emitStatus() {
    this.emit('status', this.status());
  }

  /** Accorpa gli aggiornamenti ravvicinati (es. color picker) in un solo messaggio. */
  publish(state) {
    this.lastState = state;
    this.pending = state;
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.client?.connected || !this.pending) return;
      const payload = buildWledPayload(this.pending);
      this.client.publish(`${this.topic}/api`, JSON.stringify(payload));
      this.pending = null;
    }, 80);
  }
}
