import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { LightsService } from '../../../core/lights.service';
import { NgTemplateOutlet } from '@angular/common';
import { GrinchFaceComponent } from '../../shared/grinch-face/grinch-face.component';

/**
 * Il trenino degli auguri, «Polo Nord Express»: un solo treno con tutti gli auguri in fila, come i messaggi in un
 * sistema RabbitMQ + Kafka, spiegato a parole semplici in 4 tappe:
 *   1. Scrivi        (producer)            chi ha fatto l'accesso scrive l'augurio;
 *   2. Smistamento   (RabbitMQ, exchange)  l'ufficio postale del Polo Nord lo riceve e lo smista;
 *   3. In fila       (Kafka, topic)        sale sul treno in fondo alla fila, con il suo numero (offset);
 *   4. Consegna      (consumer + ack)      le renne lo leggono e confermano ✓.
 * Quando arriva un augurio nuovo (da chiunque, via WebSocket) le tappe si accendono una dopo l'altra.
 * È una rappresentazione: i messaggi li salva il backend, non c'è un vero RabbitMQ/Kafka.
 */

const WRAP = [
  { box: '#8e1b31', ribbon: '#f0d283' },
  { box: '#1d6345', ribbon: '#f0d283' },
  { box: '#b4862a', ribbon: '#8e1b31' },
  { box: '#2b4c7e', ribbon: '#f6e4ad' },
  { box: '#6a2c70', ribbon: '#f6e4ad' },
];

/** vagone del Grinch: verde peloso */
const GRINCH = { box: '#2f6b1c', ribbon: '#c0273d' };

/** le 4 tappe del viaggio */
export const STEPS = [
  { icon: '✍️', title: 'Scrivi', text: 'scrivi l’augurio e premi «Fallo partire»', tech: 'producer' },
  { icon: '🐇', title: 'Smistamento', text: 'l’ufficio postale del Polo Nord lo riceve e lo smista', tech: 'RabbitMQ · exchange' },
  { icon: '🚂', title: 'In fila', text: 'sale sul treno, in fondo alla fila, con il suo numero', tech: 'Kafka · topic e offset' },
  { icon: '🦌', title: 'Consegna', text: 'le renne lo leggono e confermano: consegnato ✓', tech: 'consumer · ack' },
];

const SHOWN = 20;
const MIN_ITEMS = 6;
const STEP_MS = 1100;
/** quanto resta parcheggiato in evidenza il vagone appena schiantato (il Grinch, con l'allarme, resta di più) */
const CRASH_MS = 7000;
const CRASH_GRINCH_MS = 12000;

/** neve e scintille che schizzano nello schianto */
const SPLASH = Array.from({ length: 12 }, (_, k) => {
  const a = Math.PI + (k / 11) * Math.PI; // a ventaglio verso l'alto
  const d = 50 + (k % 3) * 22;
  return { tx: `${Math.round(Math.cos(a) * d * 1.6)}px`, ty: `${Math.round(Math.sin(a) * d)}px`, c: ['#fbf3d9', '#f0d283', '#fbf3d9', '#c0273d'][k % 4] };
});

export interface Vagone {
  id: number;
  n: number;
  author: string;
  text: string;
  words: string[];
  at: string;
  grinch: boolean;
  wrap: { box: string; ribbon: string };
}

type Item = { loco: true } | ({ loco: false } & Vagone);

@Component({
  selector: 'app-trenino',
  imports: [GrinchFaceComponent, NgTemplateOutlet],
  templateUrl: './trenino.component.html',
  styleUrl: './trenino.component.scss',
})
export class TreninoComponent {
  private readonly svc = inject(LightsService);
  readonly steps = STEPS;

  /** tutti gli auguri in ordine di arrivo; n = posizione nella fila (offset), da 1 */
  readonly vagoni = computed<Vagone[]>(() =>
    [...this.svc.messages()]
      .sort((a, b) => a.id - b.id)
      .map((m, i) => ({ id: m.id, n: i + 1, author: m.author || 'Anonimo', text: m.text, words: m.text.split(' '), at: m.at, grinch: !!m.grinch, wrap: m.grinch ? GRINCH : WRAP[i % WRAP.length] })),
  );
  readonly total = computed(() => this.vagoni().length);
  readonly last = computed(() => this.vagoni().at(-1) ?? null);

  /** un solo treno: locomotiva + ultimi auguri in fila (ripetuto se corto, raddoppiato per girare senza stacchi) */
  readonly loop = computed<Item[]>(() => {
    const shown = this.vagoni().slice(-SHOWN);
    const one: Item[] = [];
    do {
      one.push({ loco: true });
      shown.forEach((v) => one.push({ loco: false, ...v }));
    } while (one.length < MIN_ITEMS);
    return [...one, ...one];
  });
  readonly duration = computed(() => `${Math.max(30, this.loop().reduce((n, w) => n + (w.loco ? 14 : w.text.length + 12), 0) * 0.16)}s`);

  /** augurio in viaggio e tappa raggiunta (0-3; 4 = consegnato); null se nessun viaggio in corso */
  readonly travelling = signal<Vagone | null>(null);
  readonly step = signal<number | null>(null);
  readonly explain = signal(false);
  /** vagone appena arrivato che si schianta sul treno, nel punto visibile */
  readonly crash = signal<Vagone | null>(null);
  readonly splash = SPLASH;

  readonly status = computed(() => {
    const v = this.travelling();
    const s = this.step();
    if (!v || s === null) return null;
    return [
      v.grinch ? `${v.author} ha scritto un augurio… è un Grinch! 🟢 coperto tutto di #` : `${v.author} ha scritto un augurio`,
      `smistato dall’ufficio postale del Polo Nord`,
      `è salito sul treno: è il n° ${v.n} della fila`,
      `consegnato dalle renne ✓`,
    ].slice(0, s + 1);
  });

  private seen = -1;

  constructor() {
    const timers: ReturnType<typeof setTimeout>[] = [];
    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));
    effect(() => {
      const last = this.last();
      untracked(() => {
        if (!last) return;
        if (this.seen >= 0 && last.id > this.seen) {
          timers.forEach(clearTimeout);
          timers.length = 0;
          this.travelling.set(last);
          this.crash.set(last);
          timers.push(setTimeout(() => this.crash.update((c) => (c?.id === last.id ? null : c)), last.grinch ? CRASH_GRINCH_MS : CRASH_MS));
          for (let s = 0; s < STEPS.length; s++) timers.push(setTimeout(() => this.step.set(s), s * STEP_MS));
          timers.push(setTimeout(() => (this.travelling.set(null), this.step.set(null)), STEPS.length * STEP_MS + 3500));
        }
        this.seen = last.id;
      });
    });
  }

  isNew(v: Vagone) {
    return v.id === this.travelling()?.id || (v.id === this.last()?.id && !!v.at && Date.now() - Date.parse(v.at) < 10 * 60_000);
  }
}
