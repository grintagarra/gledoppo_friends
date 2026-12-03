import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEPARTMENTS } from './departments';
import { LightSettingsComponent } from './light-settings.component';
import { LightsService } from './lights.service';
import { Message, Person } from './models';
import { TemplateSwitcherComponent } from './template-switcher.component';

// Template 4 · "IPM": al posto dell'albero le lettere aziendali in stile insegna da luna park, color bordeaux.
// Sulle lettere ci sono 32 lampadine: la lampadina k corrisponde al LED k della striscia.
export type Pt = [number, number];

// linea centrale di ogni lettera (la stessa usata per disegnarla) e quante lampadine porta
const LETTERS: { d: string; pts: Pt[]; bulbs: number }[] = [
  { d: 'M60 40V220', pts: [[60, 220], [60, 40]], bulbs: 8 },
  {
    d: 'M150 220V40H215A55 55 0 0 1 215 150H175',
    pts: [
      [150, 220], [150, 40], [215, 40],
      ...Array.from({ length: 31 }, (_, i): Pt => {
        const a = ((i + 1) / 32) * Math.PI;
        return [215 + 55 * Math.sin(a), 95 - 55 * Math.cos(a)];
      }),
      [215, 150], [175, 150],
    ],
    bulbs: 11,
  },
  { d: 'M345 220V40L435 150L525 40V220', pts: [[345, 220], [345, 40], [435, 150], [525, 40], [525, 220]], bulbs: 13 },
];

/** n punti equidistanti lungo una spezzata, estremi compresi */
export function spread(pts: Pt[], n: number): Pt[] {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, k) => {
    let d = (k * total) / (n - 1);
    let i = 0;
    while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
    const t = Math.min(1, d / seg[i]);
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
  });
}

const BULBS = LETTERS.flatMap((l) => spread(l.pts, l.bulbs)).map(([x, y], index) => ({ x, y, index }));

const SPARKS = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 33.71 + n * 19.19) * 1e4) % 1 + 1) % 1;
  return { left: `${r(1) * 100}%`, size: `${2 + r(2) * 4}px`, duration: `${9 + r(3) * 12}s`, delay: `${-r(4) * 20}s`, drift: `${(r(5) - 0.5) * 80}px` };
});

// colori dei vagoni del trenino dei messaggi
const WAGONS = ['#8e1b31', '#1d6345', '#b4862a', '#2b4c7e', '#6a2c70'];
const MIN_WAGONS = 8;

@Component({
  selector: 'app-home-ipm',
  imports: [RouterLink, LightSettingsComponent, TemplateSwitcherComponent],
  template: `
    <div class="ipm relative isolate min-h-dvh overflow-hidden text-[#fbf3d9]">
      <!-- fari che spazzano il cielo e scintille dorate -->
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10">
        <div class="beam beam-l"></div>
        <div class="beam beam-r"></div>
        <div class="absolute left-1/2 top-[30%] h-[420px] w-[min(90vw,900px)] -translate-x-1/2 rounded-full bg-[#8e1b31]/35 blur-[90px]"></div>
      </div>
      <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden motion-reduce:hidden">
        @for (s of sparks; track $index) {
          <span class="animate-snow absolute -top-4 rounded-full bg-[#f0d283]"
                [style.left]="s.left" [style.width]="s.size" [style.height]="s.size" [style.opacity]=".55"
                [style.animation-duration]="s.duration" [style.animation-delay]="s.delay" [style.--drift]="s.drift"></span>
        }
      </div>

      <main class="mx-auto flex min-h-dvh max-w-6xl flex-col items-center px-4 pb-20 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6">
        <header class="text-center">
          <p class="font-script text-3xl text-[#f0d283] sm:text-4xl">Buon Natale da</p>
        </header>

        <!-- l'insegna IPM -->
        <svg viewBox="0 0 585 270" role="img" aria-label="Insegna IPM: ogni lampadina è una luce vera"
             class="mt-2 block w-full max-w-4xl overflow-visible">
          <defs>
            <linearGradient id="ipm-face" gradientUnits="userSpaceOnUse" x1="0" y1="12" x2="0" y2="248">
              <stop offset="0" stop-color="#a8283d" />
              <stop offset=".55" stop-color="#7a1426" />
              <stop offset="1" stop-color="#4f0b19" />
            </linearGradient>
            <radialGradient id="ipm-glass" cx=".35" cy=".3" r=".75">
              <stop offset="0" stop-color="#fff" stop-opacity=".9" />
              <stop offset=".3" stop-color="#fff" stop-opacity=".15" />
              <stop offset="1" stop-color="#000" stop-opacity=".35" />
            </radialGradient>
            <filter id="ipm-bloom" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="7" /></filter>
          </defs>

          @for (l of letters; track $index) {
            <!-- profondità 3D -->
            <path [attr.d]="l.d" transform="translate(9 11)" fill="none" stroke="#2a050d" stroke-width="56" stroke-linejoin="miter" stroke-miterlimit="1.6" />
            <!-- bordo dorato, faccia bordeaux e scanalatura delle lampadine -->
            <path [attr.d]="l.d" fill="none" stroke="#d4a437" stroke-width="58" stroke-linejoin="miter" stroke-miterlimit="1.6" />
            <path [attr.d]="l.d" fill="none" stroke="url(#ipm-face)" stroke-width="51" stroke-linejoin="miter" stroke-miterlimit="1.6" />
            <path [attr.d]="l.d" fill="none" stroke="#3d0812" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" opacity=".55" />
          }

          @for (b of bulbs(); track b.index) {
            <g class="bulb" [class.is-on]="b.person?.on" [class.is-fx]="fxActive() && b.person?.on"
               [style.animation-delay]="b.index * -0.17 + 's'"
               role="button" [attr.tabindex]="b.person ? 0 : -1"
               [attr.aria-label]="b.person ? b.person.name + (b.person.on ? ', accesa' : ', spenta') : null"
               (click)="toggle(b.person)" (keydown.enter)="toggle(b.person)" (keydown.space)="$event.preventDefault(); toggle(b.person)">
              <title>{{ b.person ? '#' + b.person.led + ' · ' + b.person.name + (b.person.on ? ' · accesa' : ' · spenta') : 'nessuna luce' }}</title>
              @if (b.person?.on) {
                <circle [attr.cx]="b.x" [attr.cy]="b.y" r="17" [attr.fill]="b.person!.color" opacity=".8" filter="url(#ipm-bloom)" />
              }
              <circle [attr.cx]="b.x" [attr.cy]="b.y" r="11" fill="#2a050d" stroke="#d4a437" stroke-width="2" />
              <circle [attr.cx]="b.x" [attr.cy]="b.y" r="8.5" [attr.fill]="b.person?.on ? b.person!.color : '#4a2a30'" />
              <circle [attr.cx]="b.x" [attr.cy]="b.y" r="8.5" fill="url(#ipm-glass)" pointer-events="none" />
            </g>
          }
        </svg>

        <p class="mt-3 font-serif text-2xl font-semibold italic text-[#f6e4ad] sm:text-3xl">Buone feste in Armonia ✦ {{ year }}</p>

        <!-- comandi delle luci reali -->
        <section class="mt-6 flex w-full max-w-3xl flex-wrap items-center gap-3 rounded-2xl border border-[#d4a437]/40 bg-[#1c0a10]/80 p-3 shadow-xl shadow-black/50 backdrop-blur sm:px-5">
          <button type="button" (click)="svc.setAll(!anyOn())" [disabled]="!svc.wsConnected()"
                  class="rounded-full px-5 py-2 text-sm font-bold transition active:scale-95 disabled:opacity-40"
                  [class]="anyOn() ? 'border border-[#d4a437]/60 bg-[#4f0b19] text-[#f6e4ad] hover:bg-[#6d1224]' : 'bg-linear-to-b from-[#f0d283] to-[#d4a437] text-[#2a050d] shadow-[0_0_18px_rgba(230,189,87,.5)]'">
            {{ anyOn() ? 'Spegni l’insegna' : 'Accendi l’insegna' }}
          </button>
          <button type="button" (click)="settingsOpen.set(true)"
                  class="rounded-full border border-[#d4a437]/50 px-4 py-2 text-sm font-semibold text-[#f6e4ad] transition hover:bg-[#d4a437]/10 active:scale-95">
            Luci &amp; effetti
          </button>
          <label class="flex min-w-44 flex-1 items-center gap-2 text-xs text-[#e7a3ad]">
            ☀
            <input type="range" min="1" max="255" [value]="svc.brightness()" [disabled]="!svc.wsConnected()"
                   (change)="svc.setBrightness(+$any($event.target).value)"
                   class="h-1.5 min-w-0 flex-1 cursor-pointer accent-[#d4a437] disabled:cursor-not-allowed" />
            <span class="w-9 text-right tabular-nums">{{ percent() }}%</span>
          </label>
          <span class="text-sm"><b class="text-lg text-[#f0d283]">{{ onCount() }}</b><span class="text-[#e7a3ad]">/{{ bulbs().length }} accese</span></span>
          <span class="size-2.5 rounded-full" [class]="online() ? 'bg-[#7fe0a8] shadow-[0_0_8px_#7fe0a8]' : 'bg-[#c94a5c]'"
                [title]="online() ? 'Insegna collegata' : 'Insegna non raggiungibile'"></span>
        </section>

        <!-- trenino dei messaggi -->
        <section class="mt-10 w-full" aria-label="Messaggi">
          <h2 class="text-center font-script text-4xl text-[#f0d283]">Il trenino degli auguri</h2>
          <div class="train relative mt-4 overflow-hidden py-6" role="marquee">
            <div class="rail absolute inset-x-0 bottom-5 h-1.5"></div>
            <div class="track flex w-max items-end gap-0" [style.animation-duration]="duration()">
              @for (w of wagons(); track $index) {
                @if (w.loco) {
                  <div class="wagon-bob flex shrink-0 items-end pl-10 pr-1 text-4xl leading-none" [style.animation-delay]="$index * 0.23 + 's'"
                       aria-hidden="true">
                    <span class="deer">🦌</span><span class="deer [animation-delay:.2s]">🦌</span><span class="inline-block -scale-x-100 text-5xl">🛷</span>
                  </div>
                } @else {
                  <span class="coupling mb-8 h-1 w-5 shrink-0 bg-[#b4862a]" aria-hidden="true"></span>
                  <article class="wagon-bob relative mb-2 max-w-[22rem] shrink-0 rounded-xl border-2 px-4 pb-3 pt-2 shadow-lg shadow-black/40"
                           [class.is-new]="w.isNew"
                           [style.background]="w.color" [style.border-color]="w.isNew ? '#f0d283' : 'rgba(255,255,255,.25)'"
                           [style.animation-delay]="$index * 0.23 + 's'">
                    @if (w.isNew) {
                      <span class="absolute -right-2 -top-3 rotate-6 rounded-full bg-[#f0d283] px-2 py-0.5 text-[10px] font-black text-[#2a050d]">NUOVO!</span>
                    }
                    <p class="text-[10px] font-bold uppercase tracking-widest text-white/70">{{ w.author }}</p>
                    <p class="mt-0.5 text-base font-semibold leading-snug text-white">
                      @for (word of w.words; track $index) {
                        <span class="word inline-block" [style.animation-delay]="$index * 0.12 + 's'">{{ word }}</span>{{ ' ' }}
                      }
                    </p>
                    <span class="wheel absolute -bottom-3 left-4"></span>
                    <span class="wheel absolute -bottom-3 right-4"></span>
                  </article>
                }
              }
            </div>
          </div>

          <!-- lascia un messaggio -->
          <form (submit)="$event.preventDefault(); send()"
                class="mx-auto mt-6 flex w-full max-w-3xl flex-col gap-2 rounded-2xl border border-[#d4a437]/40 bg-[#1c0a10]/80 p-3 backdrop-blur sm:flex-row sm:items-center">
            <input [value]="author()" (input)="author.set($any($event.target).value)" maxlength="30" placeholder="Il tuo nome"
                   class="rounded-xl border border-[#d4a437]/30 bg-[#2a050d]/70 px-3 py-2.5 text-sm text-[#fbf3d9] placeholder:text-[#e7a3ad]/60 outline-none focus:border-[#f0d283] sm:w-40" />
            <div class="relative flex-1">
              <input [value]="text()" (input)="text.set($any($event.target).value)" maxlength="140" placeholder="Scrivi un augurio da far viaggiare sul trenino…" required
                     class="w-full rounded-xl border border-[#d4a437]/30 bg-[#2a050d]/70 py-2.5 pl-3 pr-14 text-sm text-[#fbf3d9] placeholder:text-[#e7a3ad]/60 outline-none focus:border-[#f0d283]" />
              <span class="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] tabular-nums text-[#e7a3ad]/70">{{ 140 - text().length }}</span>
            </div>
            <button type="submit" [disabled]="!text().trim() || sending()"
                    class="rounded-xl bg-linear-to-b from-[#f0d283] to-[#d4a437] px-5 py-2.5 text-sm font-black text-[#2a050d] transition active:scale-95 disabled:opacity-40">
              Fallo partire 🚂
            </button>
          </form>
          <p class="mt-2 h-5 text-center text-sm" [class]="error() ? 'text-[#ff8a9a]' : 'text-[#f0d283]'" aria-live="polite">{{ error() || notice() }}</p>
        </section>

        <!-- reparti -->
        <nav class="mt-6 flex flex-wrap justify-center gap-2" aria-label="Reparti">
          @for (d of departments; track d.slug) {
            <a [routerLink]="d.slug === 'it' ? '/template/4/it' : '/' + d.slug"
               class="rounded-full border border-[#d4a437]/40 bg-[#4f0b19]/70 px-4 py-1.5 text-sm font-semibold text-[#f6e4ad] transition hover:-translate-y-0.5 hover:border-[#f0d283] hover:bg-[#7a1426]">
              {{ d.name }}
            </a>
          }
        </nav>
      </main>

      <app-light-settings [open]="settingsOpen()" (closed)="settingsOpen.set(false)" />
      <app-template-switcher />
    </div>
  `,
  styles: `
    :host { display: block; }
    .ipm { background: radial-gradient(ellipse at 50% 30%, #2c0d16 0%, #160609 55%, #0b0305 100%); font-family: system-ui, sans-serif; }

    .beam { position: absolute; top: -10%; width: 38vw; height: 120%; opacity: .16; filter: blur(6px);
            background: linear-gradient(to bottom, #f6e4ad, transparent 80%); clip-path: polygon(48% 0, 52% 0, 100% 100%, 0 100%); }
    .beam-l { left: 2%; transform-origin: 50% 0; animation: sweep 9s ease-in-out infinite alternate; }
    .beam-r { right: 2%; transform-origin: 50% 0; animation: sweep 11s ease-in-out infinite alternate-reverse; }
    @keyframes sweep { from { transform: rotate(-24deg); } to { transform: rotate(24deg); } }

    .bulb { cursor: pointer; transform-box: fill-box; transform-origin: center; transition: transform .2s ease-out; outline: none; }
    .bulb:hover, .bulb:focus-visible { transform: scale(1.25); }
    .bulb:active { transform: scale(.9); }
    .is-on { animation: flicker 3s ease-in-out infinite; }
    .is-fx { animation: hue 4s linear infinite; }
    @keyframes flicker { 0%, 100% { opacity: 1; } 47% { opacity: 1; } 50% { opacity: .75; } 53% { opacity: 1; } }
    @keyframes hue { from { filter: hue-rotate(0deg); } to { filter: hue-rotate(360deg); } }

    /* trenino: scorre da destra a sinistra, i vagoni sobbalzano e le parole fanno la ola */
    .train { mask-image: linear-gradient(to right, transparent, black 6%, black 94%, transparent); }
    .rail { background: repeating-linear-gradient(90deg, #b4862a 0 18px, #5c3a12 18px 22px); border-radius: 2px; }
    .track { animation: ride linear infinite; }
    .train:hover .track { animation-play-state: paused; }
    @keyframes ride { from { transform: translateX(0); } to { transform: translateX(-50%); } }
    .wagon-bob { animation: bob 1.1s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-.6deg); } 50% { transform: translateY(-5px) rotate(.6deg); } }
    .word { animation: wave 2.2s ease-in-out infinite; }
    @keyframes wave { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-4px) scale(1.06); } }
    .deer { display: inline-block; animation: gallop .45s ease-in-out infinite alternate; }
    @keyframes gallop { from { transform: translateY(0) rotate(-6deg); } to { transform: translateY(-7px) rotate(4deg); } }
    .wheel { width: 16px; height: 16px; border-radius: 50%; background: #2a050d; border: 3px dashed #d4a437; animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .is-new { box-shadow: 0 0 22px rgba(240, 210, 131, .7); }

    @media (prefers-reduced-motion: reduce) {
      .beam, .is-on, .is-fx, .wagon-bob, .word, .deer, .wheel { animation: none; }
      .track { animation-duration: 240s !important; }
    }
  `,
})
export class HomeIpmComponent {
  readonly svc = inject(LightsService);
  readonly departments = DEPARTMENTS;
  readonly letters = LETTERS;
  readonly sparks = SPARKS;
  readonly year = new Date().getFullYear();
  readonly settingsOpen = signal(false);

  readonly author = signal(localStorage.getItem('ipm-author') ?? '');
  readonly text = signal('');
  readonly sending = signal(false);
  readonly notice = signal('');
  readonly error = signal('');
  private readonly sentId = signal<number | null>(null);

  readonly anyOn = computed(() => this.bulbs().some((b) => b.person?.on));
  readonly onCount = computed(() => this.bulbs().filter((b) => b.person?.on).length);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly online = computed(() => this.svc.wsConnected() && !!this.svc.device()?.device);
  readonly fxActive = computed(() => this.svc.effect().fx > 0);
  /** Lampadina k ↔ persona sul LED k (solo i primi 32 LED) */
  readonly bulbs = computed(() => {
    const people = this.svc.byLed();
    return BULBS.map((b) => ({ ...b, person: people[b.index] as Person | undefined }));
  });

  /** Vagoni del trenino: locomotiva + messaggi (ripetuti se pochi), raddoppiati per uno scorrimento senza stacchi */
  readonly wagons = computed(() => {
    const list: Message[] = this.svc.messages().slice(-20).reverse();
    const msgs = list.length ? list : [{ id: 0, author: 'IPM', text: 'Scrivi il primo augurio e guardalo partire!', at: '' }];
    const latest = this.sentId() ?? list[0]?.id;
    const recent = (m: Message) => m.id === latest && !!m.at && Date.now() - Date.parse(m.at) < 10 * 60_000;
    const one: { loco: boolean; author?: string; words?: string[]; color?: string; isNew?: boolean }[] = [];
    do {
      one.push({ loco: true });
      msgs.forEach((m, i) => one.push({ loco: false, author: m.author, words: m.text.split(' '), color: WAGONS[i % WAGONS.length], isNew: recent(m) }));
    } while (one.length < MIN_WAGONS);
    return [...one, ...one];
  });
  /** Velocità costante: più vagoni = giro più lungo */
  readonly duration = computed(() => {
    const chars = this.wagons().reduce((n, w) => n + (w.words?.join(' ').length ?? 12) + 10, 0) / 2;
    return `${Math.max(25, chars * 0.32)}s`;
  });

  toggle(person: Person | undefined) {
    if (person) this.svc.toggle(person.id);
  }

  send() {
    const text = this.text().trim();
    if (!text || this.sending()) return;
    this.sending.set(true);
    this.error.set('');
    localStorage.setItem('ipm-author', this.author().trim());
    this.svc.sendMessage(this.author().trim(), text).subscribe({
      next: (m) => {
        this.sentId.set(m.id);
        this.text.set('');
        this.sending.set(false);
        this.notice.set('Tutti a bordo! Il tuo augurio è sul trenino 🎉');
        setTimeout(() => this.notice.set(''), 5000);
      },
      error: (e) => {
        this.sending.set(false);
        this.error.set(e?.error?.error ?? 'Messaggio non inviato, riprova');
      },
    });
  }
}
