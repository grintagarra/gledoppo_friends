import { Component, DestroyRef, ElementRef, afterRenderEffect, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { LightsService } from '../../../core/lights.service';
import { NgTemplateOutlet } from '@angular/common';
import { GrinchFaceComponent } from '../../shared/grinch-face/grinch-face.component';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { Person } from '../../../core/models';

/**
 * Il trenino degli auguri, «Polo Nord Express»: un solo treno con tutti gli auguri in fila, in ordine di arrivo.
 * Quando arriva un augurio nuovo (da chiunque, via WebSocket) il suo vagone cade dall'alto e si schianta sul treno.
 * I messaggi li salva il backend (messages.json).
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

/** moltiplicatori del pulsante «Più veloce» */
const SPEEDS = [1, 1.5, 2, 3, 4];
const SPEED_KEY = 'trenino-velocita';
function readSpeed() {
  try {
    const v = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(v) ? v : 1;
  } catch {
    return 1;
  }
}
const SHOWN = 20;
const MIN_ITEMS = 6;
/** per quanto l'augurio appena arrivato resta «in viaggio» (badge NUOVO! sul suo vagone) */
const TRAVEL_MS = 7900;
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
  /** chi l'ha scritto (cercato per nome): il suo volto, foto o disegno, sul vagone; assente per «Anonimo» o nomi che non ci sono più */
  person?: Person;
}

type Item = { loco: true } | ({ loco: false } & Vagone);

@Component({
  selector: 'app-trenino',
  imports: [GrinchFaceComponent, NgTemplateOutlet, AvatarComponent],
  templateUrl: './trenino.component.html',
  styleUrl: './trenino.component.scss',
})
export class TreninoComponent {
  private readonly svc = inject(LightsService);

  /** tutti gli auguri in ordine di arrivo; n = posizione nella fila (offset), da 1 */
  readonly vagoni = computed<Vagone[]>(() => {
    const byName = new Map(this.svc.people().map((p) => [p.name, p]));
    return [...this.svc.messages()]
      .sort((a, b) => a.id - b.id)
      .map((m, i) => ({ id: m.id, n: i + 1, author: m.author || 'Anonimo', text: m.text, words: m.text.split(' '), at: m.at, grinch: !!m.grinch, wrap: m.grinch ? GRINCH : WRAP[i % WRAP.length], person: byName.get(m.author) }));
  });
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
  /** durata di un giro alla velocità normale (×1): già il doppio più veloce di prima (0,08 s per carattere, minimo 15 s) */
  readonly duration = computed(() => `${Math.max(15, this.loop().reduce((n, w) => n + (w.loco ? 14 : w.text.length + 12), 0) * 0.08)}s`);

  /** pulsante «Più veloce»: moltiplica la velocità (×1 → ×1,5 → ×2 → ×3 → ×4 → di nuovo ×1); resta salvato nel browser */
  readonly speeds = SPEEDS;
  readonly speed = signal(readSpeed());
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  faster() {
    const i = SPEEDS.indexOf(this.speed());
    this.speed.set(SPEEDS[(i + 1) % SPEEDS.length]);
    try { localStorage.setItem(SPEED_KEY, String(this.speed())); } catch { /* niente: vale finché la pagina è aperta */ }
  }
  isMax() {
    return this.speed() === SPEEDS[SPEEDS.length - 1];
  }

  /** augurio appena arrivato; null se nessuno in viaggio */
  readonly travelling = signal<Vagone | null>(null);
  /** vagone appena arrivato che si schianta sul treno, nel punto visibile */
  readonly crash = signal<Vagone | null>(null);
  readonly splash = SPLASH;

  private seen = -1;

  constructor() {
    // la velocità si cambia con playbackRate dell'animazione: il treno accelera da dove si trova, senza salti
    afterRenderEffect(() => {
      const el = this.track()?.nativeElement;
      const rate = this.speed();
      this.duration();
      el?.getAnimations().forEach((a) => (a.playbackRate = rate));
    });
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
          timers.push(setTimeout(() => this.travelling.set(null), TRAVEL_MS));
        }
        this.seen = last.id;
      });
    });
  }

  isNew(v: Vagone) {
    return v.id === this.travelling()?.id || (v.id === this.last()?.id && !!v.at && Date.now() - Date.parse(v.at) < 10 * 60_000);
  }
}
