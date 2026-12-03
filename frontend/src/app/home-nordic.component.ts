import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEPARTMENTS } from './departments';
import { LightSettingsComponent } from './light-settings.component';
import { LightsService } from './lights.service';
import { Person } from './models';
import { TemplateSwitcherComponent } from './template-switcher.component';

// Template 2 · "Nordico": carta color crema, tipografia editoriale, albero a strati con una ghirlanda a spirale.
// Ogni lucina della ghirlanda è un LED reale: la lucina k corrisponde al LED k della striscia.
const LIGHTS = 50;
const TOP = 78;
const BOTTOM = 470;
const TURNS = 5.5;

interface Bulb { x: number; y: number; index: number; front: boolean; r: number }

const BULBS: Bulb[] = Array.from({ length: LIGHTS }, (_, i) => {
  const t = (i + 0.5) / LIGHTS;
  const y = TOP + t * (BOTTOM - TOP);
  const half = 14 + t * 152;
  const a = t * TURNS * 2 * Math.PI;
  const depth = Math.cos(a); // > 0 davanti all'albero, < 0 dietro
  return { x: 200 + Math.sin(a) * half, y: y + depth * 6, index: i, front: depth > -0.2, r: 6.5 + depth * 1.8 };
});

// filo della ghirlanda: tratti davanti e dietro separati, così quelli dietro restano "sotto" i rami
const WIRE = (() => {
  const back: string[] = [];
  const front: string[] = [];
  for (let s = 0; s < 400; s++) {
    const t0 = s / 400;
    const t1 = (s + 1) / 400;
    const pt = (t: number) => {
      const a = t * TURNS * 2 * Math.PI;
      return { x: 200 + Math.sin(a) * (14 + t * 152), y: TOP + t * (BOTTOM - TOP) + Math.cos(a) * 6, d: Math.cos(a) };
    };
    const p0 = pt(t0);
    const p1 = pt(t1);
    (p0.d > -0.2 ? front : back).push(`M${p0.x.toFixed(1)},${p0.y.toFixed(1)}L${p1.x.toFixed(1)},${p1.y.toFixed(1)}`);
  }
  return { back: back.join(''), front: front.join('') };
})();

// rami a strati, dal basso verso l'alto
const LAYERS = [0, 1, 2, 3, 4, 5].map((i) => {
  const yb = 480 - i * 70;
  const w = 175 - i * 26;
  const h = 120;
  return `M${200 - w},${yb} Q200,${yb - 26} ${200 + w},${yb} L200,${yb - h} Z`;
});

const FLAKES = Array.from({ length: 28 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 91.17 + n * 13.7) * 1e4) % 1 + 1) % 1;
  return { left: `${r(1) * 100}%`, size: `${3 + r(2) * 5}px`, duration: `${14 + r(3) * 14}s`, delay: `${-r(4) * 28}s`, drift: `${(r(5) - 0.5) * 60}px` };
});

@Component({
  selector: 'app-home-nordic',
  imports: [RouterLink, LightSettingsComponent, TemplateSwitcherComponent],
  template: `
    <div class="nordic relative isolate min-h-dvh overflow-hidden">
      <!-- neve leggera -->
      <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden motion-reduce:hidden">
        @for (f of flakes; track $index) {
          <span class="animate-snow absolute -top-4 rounded-full bg-[#c9d3dc]"
                [style.left]="f.left" [style.width]="f.size" [style.height]="f.size"
                [style.animation-duration]="f.duration" [style.animation-delay]="f.delay" [style.--drift]="f.drift"></span>
        }
      </div>

      <main class="mx-auto grid min-h-dvh max-w-6xl gap-8 px-5 pb-20 pt-[max(2rem,env(safe-area-inset-top))]
                   sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14 lg:pb-12">

        <!-- colonna testo -->
        <section class="order-2 lg:order-1">
          <p class="flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-[#b3202d]">
            <span class="h-px w-10 bg-[#b3202d]"></span> Natale {{ year }}
          </p>
          <h1 class="mt-4 font-serif text-5xl font-bold leading-[0.95] text-[#1e2a3a] sm:text-6xl lg:text-7xl">
            Buon Natale<br /><em class="font-semibold text-[#b3202d]">in Armonia</em>
          </h1>
          <p class="mt-5 max-w-md text-[15px] leading-relaxed text-[#4a5563]">
            Ogni lucina della ghirlanda è una persona dell'ufficio. Toccala per accenderla o spegnerla:
            l'albero vero, in sala, si accende con lei.
          </p>

          <!-- comandi delle luci reali -->
          <div class="mt-7 rounded-2xl border border-[#1e2a3a]/10 bg-white/70 p-4 shadow-[0_10px_30px_-12px_rgba(30,42,58,0.25)]">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" (click)="svc.setAll(!anyOn())" [disabled]="!svc.wsConnected()"
                      class="rounded-full px-5 py-2.5 text-sm font-semibold transition active:scale-95 disabled:opacity-40"
                      [class]="anyOn() ? 'bg-[#1e2a3a] text-white hover:bg-[#2c3b50]' : 'bg-[#b3202d] text-white hover:bg-[#9a1a26]'">
                {{ anyOn() ? 'Spegni tutte' : 'Accendi tutte' }}
              </button>
              <button type="button" (click)="settingsOpen.set(true)"
                      class="rounded-full border border-[#1e2a3a]/20 px-5 py-2.5 text-sm font-semibold text-[#1e2a3a] transition hover:bg-[#1e2a3a]/5 active:scale-95">
                Luci &amp; effetti
              </button>
              <p class="ml-auto text-right leading-none">
                <span class="font-serif text-3xl font-bold text-[#1e2a3a]">{{ svc.onCount() }}</span>
                <span class="text-sm text-[#8a94a3]"> / {{ svc.people().length }}</span>
                <span class="block pt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a94a3]">accese</span>
              </p>
            </div>
            <label class="mt-4 flex items-center gap-3 text-xs font-semibold text-[#4a5563]">
              Luminosità
              <input type="range" min="1" max="255" [value]="svc.brightness()" [disabled]="!svc.wsConnected()"
                     (change)="svc.setBrightness(+$any($event.target).value)"
                     class="h-1 min-w-0 flex-1 cursor-pointer accent-[#b3202d] disabled:cursor-not-allowed" />
              <span class="w-9 text-right tabular-nums">{{ percent() }}%</span>
            </label>
            <p class="mt-3 flex items-center gap-2 text-[11px] text-[#8a94a3]">
              <span class="size-2 rounded-full" [class]="online() ? 'bg-[#3c9a5f]' : 'bg-[#b3202d]'"></span>
              {{ online() ? 'Albero collegato' : 'Albero non raggiungibile' }}
            </p>
          </div>

          <!-- reparti -->
          <h2 class="mt-9 text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-[#8a94a3]">Il tuo reparto</h2>
          <ol class="mt-3 border-t border-[#1e2a3a]/15">
            @for (d of departments; track d.slug; let i = $index) {
              <li class="border-b border-[#1e2a3a]/15">
                <a [routerLink]="'/' + d.slug"
                   class="group flex items-baseline gap-4 py-3 transition hover:pl-2 focus-visible:outline-2 focus-visible:outline-[#b3202d]">
                  <span class="w-6 text-xs tabular-nums text-[#b3202d]">{{ (i + 1).toString().padStart(2, '0') }}</span>
                  <span class="font-serif text-2xl font-semibold text-[#1e2a3a]">{{ d.name }}</span>
                  <span class="ml-auto text-lg text-[#8a94a3] transition group-hover:translate-x-1 group-hover:text-[#b3202d]">→</span>
                </a>
              </li>
            }
          </ol>
        </section>

        <!-- albero con ghirlanda -->
        <section class="order-1 lg:order-2">
          <svg viewBox="0 0 400 540" role="img" aria-label="Albero con ghirlanda: ogni lucina è una luce dell'albero vero"
               class="mx-auto block h-[60vh] max-h-[720px] min-h-[360px] w-full overflow-visible">
            <defs>
              <filter id="nd-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5" /></filter>
            </defs>
            <ellipse cx="200" cy="508" rx="170" ry="14" fill="#1e2a3a" opacity=".08" />
            <rect x="186" y="470" width="28" height="36" rx="3" fill="#7a5236" />
            @for (l of layers; track $index; let i = $index) {
              <path [attr.d]="l" [attr.fill]="i % 2 ? '#24573c' : '#1f4a33'" />
            }
            <!-- ghirlanda: prima il giro sul retro (più tenue), poi quello davanti -->
            <path [attr.d]="wire.back" fill="none" stroke="#e8dcc0" stroke-width="1" opacity=".25" />
            <path [attr.d]="wire.front" fill="none" stroke="#e8dcc0" stroke-width="1.3" opacity=".8" />
            @for (b of sortedBulbs(); track b.index) {
                <g class="bulb" [class.is-back]="!b.front" role="button" [attr.tabindex]="b.person ? 0 : -1"
                   [attr.aria-label]="b.person ? b.person.name + (b.person.on ? ', accesa' : ', spenta') : null"
                   (click)="toggle(b.person)" (keydown.enter)="toggle(b.person)" (keydown.space)="$event.preventDefault(); toggle(b.person)">
                  <title>{{ label(b.person) }}</title>
                  @if (b.person?.on) {
                    <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="b.r * 2.2" [attr.fill]="b.person!.color" opacity=".7" filter="url(#nd-glow)" />
                  }
                  <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="b.r"
                          [attr.fill]="b.person?.on ? b.person!.color : '#f5efe3'"
                          [attr.stroke]="b.person?.on ? '#fff' : '#b9ad92'" stroke-width="1.2" />
                  <circle [attr.cx]="b.x - b.r * .3" [attr.cy]="b.y - b.r * .3" [attr.r]="b.r * .3" fill="#fff" opacity=".7" pointer-events="none" />
                </g>
            }
            <!-- stella nordica -->
            <g transform="translate(200 52)">
              <polygon [attr.points]="star" fill="#d9a62e" />
              <circle r="4" fill="#f5efe3" />
            </g>
          </svg>
          <p class="mt-1 text-center text-xs text-[#8a94a3]">Le lucine più tenui sono quelle sul retro: si toccano lo stesso</p>
        </section>
      </main>

      <app-light-settings [open]="settingsOpen()" (closed)="settingsOpen.set(false)" />
      <app-template-switcher />
    </div>
  `,
  styles: `
    :host { display: block; }
    .nordic { background: radial-gradient(ellipse at 70% 30%, #fffaf0 0%, #f5efe3 55%, #ebe2d0 100%); color: #1e2a3a; }
    .bulb { cursor: pointer; transform-box: fill-box; transform-origin: center; transition: transform .2s ease-out; outline: none; }
    .bulb:hover, .bulb:focus-visible { transform: scale(1.3); }
    .bulb:active { transform: scale(.9); }
    .is-back { opacity: .5; }
  `,
})
export class HomeNordicComponent {
  readonly svc = inject(LightsService);
  readonly departments = DEPARTMENTS;
  readonly flakes = FLAKES;
  readonly layers = LAYERS;
  readonly wire = WIRE;
  readonly year = new Date().getFullYear();
  readonly settingsOpen = signal(false);
  readonly star = Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 === 0 ? 24 : 9;
    const a = -Math.PI / 2 + (i * Math.PI) / 8;
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

  readonly anyOn = computed(() => this.svc.onCount() > 0);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly online = computed(() => this.svc.wsConnected() && !!this.svc.device()?.device);
  /** Lucina k ↔ persona sul LED k */
  readonly bulbs = computed(() => {
    const people = this.svc.byLed();
    return BULBS.map((b) => ({ ...b, person: people[b.index] as Person | undefined }));
  });
  /** Prima quelle sul retro, così quelle davanti restano sopra */
  readonly sortedBulbs = computed(() => [...this.bulbs()].sort((a, b) => Number(a.front) - Number(b.front)));

  toggle(person: Person | undefined) {
    if (person) this.svc.toggle(person.id);
  }

  label(p: Person | undefined) {
    return p ? `#${p.led} · ${p.name}${p.on ? ' · accesa' : ' · spenta'}` : 'nessuna luce';
  }
}
