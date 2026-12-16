import { Component, DestroyRef, ElementRef, afterRenderEffect, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { LightsService } from '../../../core/lights.service';
import { NgTemplateOutlet } from '@angular/common';
import { GrinchFaceComponent } from '../../shared/grinch-face/grinch-face.component';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { Person, Reaction } from '../../../core/models';
import { AuthService } from '../../../core/auth.service';

/**
 * Il trenino degli auguri, «Polo Nord Express»: un solo treno con tutti gli auguri in fila, in ordine di arrivo.
 * Quando arriva un augurio nuovo (da chiunque, via WebSocket) il suo vagone cade dall'alto e si schianta sul treno.
 * I messaggi li salva il backend (messages.json).
 * Ogni augurio si può commentare (i commenti sono vagoncini più piccoli agganciati dietro al suo vagone)
 * e ognuno può lasciare una reazione: ❤️ Mi piace, 😂 Che ridere, 🎄 Auguri, 👎 Non mi piace (una sola a testa).
 */

/** le 4 reazioni, nell'ordine in cui compaiono sul vagone */
export const REAZIONI: { key: Reaction; emoji: string; label: string }[] = [
  { key: 'cuore', emoji: '❤️', label: 'Mi piace' },
  { key: 'ridere', emoji: '😂', label: 'Che ridere' },
  { key: 'auguri', emoji: '🎄', label: 'Auguri!' },
  { key: 'giu', emoji: '👎', label: 'Non mi piace' },
];
const MAX_TEXT = 140;

const WRAP = [
  { box: '#8e1b31', ribbon: '#f0d283' },
  { box: '#1d6345', ribbon: '#f0d283' },
  { box: '#b4862a', ribbon: '#8e1b31' },
  { box: '#2b4c7e', ribbon: '#f6e4ad' },
  { box: '#6a2c70', ribbon: '#f6e4ad' },
];

/** vagone del Grinch: verde peloso */
const GRINCH = { box: '#2f6b1c', ribbon: '#c0273d' };

/** moltiplicatori del pulsante «Più lento»: si parte da ×4 e si scende fino a ×1 */
const SPEEDS = [4, 3, 2, 1.5, 1];
const DEFAULT_SPEED = 4;
/** chiave nuova: la scelta salvata quando si partiva da ×1 non vale più, tutti ripartono da ×4 */
const SPEED_KEY = 'trenino-velocita-v2';
function readSpeed() {
  try {
    const v = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(v) ? v : DEFAULT_SPEED;
  } catch {
    return DEFAULT_SPEED;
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
  /** foto del messaggio (/api/foto/…): la cartolina in cima al vagone */
  photo?: string;
  /** i commenti: vagoncini agganciati dietro, nell'ordine in cui sono arrivati */
  comments: Vagoncino[];
  /** le 4 reazioni con il conteggio; mine = è quella di chi guarda */
  reactions: { key: Reaction; emoji: string; label: string; count: number; mine: boolean; who: string }[];
}

export interface Vagoncino {
  id: number;
  author: string;
  text: string;
  grinch: boolean;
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
  readonly auth = inject(AuthService);

  /** tutti gli auguri in ordine di arrivo; n = posizione nella fila (offset), da 1 */
  readonly vagoni = computed<Vagone[]>(() => {
    const people = this.svc.people();
    const byName = new Map(people.map((p) => [p.name, p]));
    const nameOf = new Map(people.map((p) => [p.id, p.name]));
    const me = this.auth.user()?.id;
    return [...this.svc.messages()]
      .sort((a, b) => a.id - b.id)
      .map((m, i) => ({
        id: m.id, n: i + 1, author: m.author || 'Anonimo', text: m.text, words: m.text.split(' '), at: m.at, grinch: !!m.grinch,
        wrap: m.grinch ? GRINCH : WRAP[i % WRAP.length], person: byName.get(m.author), photo: m.photo,
        comments: (m.comments ?? []).map((c) => ({ id: c.id, author: c.author || 'Anonimo', text: c.text, grinch: !!c.grinch, person: byName.get(c.author) })),
        reactions: REAZIONI.map((r) => {
          const ids = m.reactions?.[r.key] ?? [];
          return { ...r, count: ids.length, mine: me !== undefined && ids.includes(me), who: ids.map((id) => nameOf.get(id) ?? '?').join(', ') };
        }),
      }));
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
  readonly duration = computed(() => `${Math.max(15, this.loop().reduce((n, w) => n + (w.loco ? 14 : w.text.length + 24 + (w.photo ? 20 : 0) + w.comments.reduce((c, x) => c + x.text.length * 0.7 + 10, 0)), 0) * 0.08)}s`);

  /** pulsante «Più lento»: ×4 (di partenza) → ×3 → ×2 → ×1,5 → ×1, poi «Torna veloce» riporta a ×4; resta salvato nel browser */
  readonly speeds = SPEEDS;
  readonly speed = signal(readSpeed());
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  slower() {
    const i = SPEEDS.indexOf(this.speed());
    this.speed.set(SPEEDS[(i + 1) % SPEEDS.length]);
    try { localStorage.setItem(SPEED_KEY, String(this.speed())); } catch { /* niente: vale finché la pagina è aperta */ }
  }
  /** già al minimo (×1): il pulsante riporta a ×4 */
  isMin() {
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

  /** reazione: clic sulla propria la toglie, su un'altra la cambia (una sola a testa). Senza PIN non si reagisce. */
  react(v: Vagone, key: Reaction) {
    const me = this.auth.user();
    if (!me) return;
    const mine = v.reactions.find((r) => r.mine)?.key;
    this.svc.react(v.id, me.id, mine === key ? null : key);
  }
  reactLabel(r: Vagone['reactions'][number]) {
    const base = `${r.label}: ${r.count}${r.mine ? ' (la tua reazione)' : ''}`;
    if (!this.auth.user()) return `${base}. Entra con il PIN per reagire`;
    return r.who ? `${base} · ${r.who}` : base;
  }

  // --- finestra per commentare: si apre fuori dal treno, così il vagone può continuare a correre
  readonly maxText = MAX_TEXT;
  readonly replyTo = signal<Vagone | null>(null);
  readonly replyText = signal('');
  readonly replySending = signal(false);
  readonly replyError = signal('');
  /** appena si apre la finestra, il cursore è già nel campo */
  private readonly replyInput = viewChild<ElementRef<HTMLInputElement>>('replyInput');
  private readonly focusReply = effect(() => this.replyInput()?.nativeElement.focus());
  openReply(v: Vagone) {
    this.replyTo.set(v);
    this.replyText.set('');
    this.replyError.set('');
  }
  closeReply() {
    this.replyTo.set(null);
  }
  sendReply() {
    const v = this.replyTo();
    const text = this.replyText().trim();
    if (!v || !text || this.replySending()) return;
    this.replySending.set(true);
    this.replyError.set('');
    this.svc.commentMessage(v.id, text).subscribe({
      next: () => {
        this.replySending.set(false);
        this.replyTo.set(null);
      },
      error: (e) => {
        this.replySending.set(false);
        this.replyError.set(e?.error?.error ?? 'Commento non inviato, riprova');
      },
    });
  }

  isNew(v: Vagone) {
    return v.id === this.travelling()?.id || (v.id === this.last()?.id && !!v.at && Date.now() - Date.parse(v.at) < 10 * 60_000);
  }
}
