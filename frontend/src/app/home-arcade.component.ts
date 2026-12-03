import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEPARTMENTS } from './departments';
import { LightSettingsComponent } from './light-settings.component';
import { LightsService } from './lights.service';
import { Person } from './models';
import { TemplateSwitcherComponent } from './template-switcher.component';

// Template 3 · "Arcade": notte synthwave al neon, albero in pixel art.
// Alcuni pixel dell'albero sono LED reali: il pixel-luce k corrisponde al LED k della striscia.
const LIGHTS = 50;
const ROWS = 14;
const CELL = 14;
const W = (ROWS * 2 - 1) * CELL; // larghezza dell'ultima riga
const TOP = 3 * CELL;            // spazio per la stella

interface Pixel { x: number; y: number; light: number | null; shade: string }

const PIXELS: Pixel[] = (() => {
  const all: Pixel[] = [];
  const candidates: Pixel[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= 2 * r; c++) {
      const x = W / 2 - CELL / 2 + (c - r) * CELL;
      const p: Pixel = { x, y: TOP + r * CELL, light: null, shade: (r * 7 + c * 3) % 5 === 0 ? '#1f8a4c' : (r + c) % 2 ? '#14663a' : '#105530' };
      all.push(p);
      if (r > 0 && (c + r) % 3 === 0) candidates.push(p);
    }
  }
  // distribuisco i LED in modo uniforme tra i pixel candidati
  for (let k = 0; k < LIGHTS; k++) candidates[Math.floor((k * candidates.length) / LIGHTS)].light = k;
  return all;
})();

const STAR = [[0, -2], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [1, 1]]
  .map(([dx, dy]) => ({ x: W / 2 - CELL / 2 + dx * CELL, y: TOP - CELL + dy * CELL }));
const TRUNK = [-1, 0, 1].flatMap((dx) => [0, 1].map((dy) => ({ x: W / 2 - CELL / 2 + dx * CELL, y: TOP + (ROWS + dy) * CELL })));

const STARS = Array.from({ length: 60 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 45.31 + n * 7.77) * 1e4) % 1 + 1) % 1;
  return { left: `${r(1) * 100}%`, top: `${r(2) * 55}%`, size: r(3) > 0.85 ? 3 : 2, delay: `${-r(4) * 3}s` };
});

@Component({
  selector: 'app-home-arcade',
  imports: [RouterLink, LightSettingsComponent, TemplateSwitcherComponent],
  template: `
    <div class="arcade relative isolate min-h-dvh overflow-hidden text-[#f4f0ff]">
      <!-- cielo stellato, sole al neon e pavimento a griglia in prospettiva -->
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10">
        @for (s of stars; track $index) {
          <span class="animate-twinkle absolute bg-white" [style.left]="s.left" [style.top]="s.top"
                [style.width.px]="s.size" [style.height.px]="s.size" [style.animation-delay]="s.delay"></span>
        }
        <div class="sun absolute left-1/2 top-[18%] size-[min(70vw,520px)] -translate-x-1/2 rounded-full"></div>
        <div class="floor absolute inset-x-0 bottom-0 h-[38%]"></div>
      </div>
      <div aria-hidden="true" class="scanlines pointer-events-none fixed inset-0 z-40"></div>

      <main class="relative mx-auto flex min-h-dvh max-w-5xl flex-col items-center px-4 pb-20 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6">
        <header class="text-center">
          <p class="pixel text-[9px] tracking-widest text-[#33f0ff] sm:text-[11px]">★ LIVELLO {{ year }} ★</p>
          <h1 class="pixel neon mt-4 text-[22px] leading-[1.4] text-[#ff4fd8] sm:text-4xl">
            BUON NATALE<br />IN ARMONIA
          </h1>
          <p class="pixel mt-4 text-[9px] text-[#fff36b] sm:text-[10px]">
            <span class="animate-blink motion-reduce:animate-none">▶</span> PREMI UNA LUCE PER GIOCARE
          </p>
        </header>

        <!-- l'albero in pixel art -->
        <svg [attr.viewBox]="'-8 0 ' + (w + 16) + ' ' + h" role="img" aria-label="Albero in pixel art: i pixel luminosi sono le luci dell'albero vero"
             class="mt-6 block h-[50vh] max-h-[560px] min-h-[300px] w-full" shape-rendering="crispEdges">
          @for (p of star; track $index) {
            <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="cell" [attr.height]="cell" fill="#fff36b" class="star-px" />
          }
          @for (p of trunk; track $index) {
            <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="cell" [attr.height]="cell" fill="#7a3b1f" />
          }
          @for (p of pixels(); track $index) {
            @if (p.light === null) {
              <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="cell" [attr.height]="cell" [attr.fill]="p.shade" />
            } @else {
              <g class="px-light" role="button" [attr.tabindex]="p.person ? 0 : -1"
                 [attr.aria-label]="p.person ? p.person.name + (p.person.on ? ', accesa' : ', spenta') : null"
                 (click)="toggle(p.person)" (keydown.enter)="toggle(p.person)" (keydown.space)="$event.preventDefault(); toggle(p.person)">
                <title>{{ p.person ? 'P' + p.person.led + ' · ' + p.person.name + (p.person.on ? ' · ON' : ' · OFF') : 'slot vuoto' }}</title>
                <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="cell" [attr.height]="cell" fill="#0b2a1a" />
                <rect [attr.x]="p.x + 2" [attr.y]="p.y + 2" [attr.width]="cell - 4" [attr.height]="cell - 4"
                      [attr.fill]="p.person?.on ? p.person!.color : '#2b2140'"
                      [style.filter]="p.person?.on ? 'drop-shadow(0 0 4px ' + p.person!.color + ')' : null" />
                @if (p.person?.on) {
                  <rect [attr.x]="p.x + 3" [attr.y]="p.y + 3" width="3" height="3" fill="#fff" opacity=".8" />
                }
              </g>
            }
          }
        </svg>

        <!-- pannello comandi stile cabinato -->
        <section class="mt-4 w-full max-w-xl border-4 border-[#33f0ff] bg-[#120626]/90 p-4 shadow-[0_0_0_4px_#120626,0_0_24px_#33f0ff80]">
          <div class="pixel flex items-center justify-between text-[9px] sm:text-[10px]">
            <span class="text-[#33f0ff]">1UP</span>
            <span>LUCI <span class="text-[#fff36b]">{{ pad(svc.onCount()) }}</span>/{{ pad(svc.people().length) }}</span>
            <span [class]="online() ? 'text-[#5dff8a]' : 'text-[#ff4f6d]'">{{ online() ? '● ONLINE' : '● OFFLINE' }}</span>
          </div>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" (click)="svc.setAll(!anyOn())" [disabled]="!svc.wsConnected()"
                    class="pixel arcade-btn bg-[#ff4fd8] text-[10px] text-[#120626] disabled:opacity-40">
              {{ anyOn() ? 'GAME OVER' : 'START' }}
            </button>
            <button type="button" (click)="settingsOpen.set(true)"
                    class="pixel arcade-btn bg-[#33f0ff] text-[10px] text-[#120626]">
              EFFETTI
            </button>
            <label class="pixel flex min-w-40 flex-1 items-center gap-2 text-[9px]">
              <span class="text-[#fff36b]">LUM</span>
              <input type="range" min="1" max="255" [value]="svc.brightness()" [disabled]="!svc.wsConnected()"
                     (change)="svc.setBrightness(+$any($event.target).value)"
                     class="h-2 min-w-0 flex-1 cursor-pointer accent-[#fff36b] disabled:cursor-not-allowed" />
              <span class="w-8 text-right">{{ percent() }}</span>
            </label>
          </div>
          <p class="pixel mt-3 text-[8px] leading-relaxed text-[#a99bd1]">START accende tutto · GAME OVER spegne tutto</p>
        </section>

        <!-- reparti = selezione del giocatore -->
        <h2 class="pixel mt-8 text-[10px] text-[#33f0ff] sm:text-xs">SELEZIONA IL GIOCATORE</h2>
        <nav class="mt-4 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Reparti">
          @for (d of departments; track d.slug; let i = $index) {
            <a [routerLink]="'/' + d.slug"
               class="pixel group flex items-center gap-2 border-2 border-[#ff4fd8] bg-[#120626]/85 px-3 py-3 text-[9px] uppercase
                      transition hover:-translate-y-0.5 hover:bg-[#ff4fd8] hover:text-[#120626]
                      focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff36b] sm:text-[10px]">
              <span class="text-[#fff36b] group-hover:text-[#120626]">P{{ i + 1 }}</span>
              <span class="truncate">{{ d.name }}</span>
              <span class="ml-auto opacity-0 transition group-hover:opacity-100">▶</span>
            </a>
          }
        </nav>
        <p class="pixel mt-8 text-[8px] text-[#a99bd1]">© {{ year }} ALBERO-LUCI · INSERT COIN</p>
      </main>

      <app-light-settings [open]="settingsOpen()" (closed)="settingsOpen.set(false)" />
      <app-template-switcher />
    </div>
  `,
  styles: `
    :host { display: block; }
    .arcade { background: linear-gradient(#0b0420 0%, #1c0b3d 45%, #3a0f55 62%, #0b0420 63%); }
    .pixel { font-family: 'Press Start 2P', var(--font-mono); }
    .neon { text-shadow: 0 0 6px #ff4fd8, 0 0 18px #ff4fd8, 3px 3px 0 #33f0ff; }
    .sun {
      background: repeating-linear-gradient(to bottom, transparent 0 58%, #0b0420 58% 62%, transparent 62% 68%, #0b0420 68% 73%, transparent 73% 80%, #0b0420 80% 87%, transparent 87%),
                  linear-gradient(#fff36b, #ff8a3d 45%, #ff4fd8 80%);
      opacity: .35; filter: blur(.5px);
    }
    .floor {
      background-image: linear-gradient(#ff4fd8 2px, transparent 2px), linear-gradient(90deg, #ff4fd8 2px, transparent 2px);
      background-size: 60px 40px;
      transform: perspective(300px) rotateX(60deg); transform-origin: bottom;
      mask-image: linear-gradient(to top, black 30%, transparent);
      opacity: .45; animation: floor 1.2s linear infinite;
    }
    @keyframes floor { to { background-position: 0 40px; } }
    .scanlines { background: repeating-linear-gradient(to bottom, rgba(0,0,0,.18) 0 1px, transparent 1px 3px); mix-blend-mode: multiply; }
    .arcade-btn { padding: .9rem 1.1rem; box-shadow: 0 4px 0 #000a, inset -3px -3px 0 #0004; transition: transform .1s; }
    .arcade-btn:active { transform: translateY(3px); box-shadow: 0 1px 0 #000a; }
    .px-light { cursor: pointer; outline: none; }
    .px-light:hover rect:first-child, .px-light:focus-visible rect:first-child { fill: #fff36b; }
    .star-px { animation: star 1.6s steps(2) infinite; }
    @keyframes star { 50% { fill: #fff; } }
    @media (prefers-reduced-motion: reduce) { .floor, .star-px { animation: none; } }
  `,
})
export class HomeArcadeComponent {
  readonly svc = inject(LightsService);
  readonly departments = DEPARTMENTS;
  readonly stars = STARS;
  readonly star = STAR;
  readonly trunk = TRUNK;
  readonly cell = CELL;
  readonly w = W;
  readonly h = TOP + (ROWS + 2) * CELL;
  readonly year = new Date().getFullYear();
  readonly settingsOpen = signal(false);

  readonly anyOn = computed(() => this.svc.onCount() > 0);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly online = computed(() => this.svc.wsConnected() && !!this.svc.device()?.device);
  /** Pixel-luce k ↔ persona sul LED k */
  readonly pixels = computed(() => {
    const people = this.svc.byLed();
    return PIXELS.map((p) => ({ ...p, person: p.light === null ? undefined : (people[p.light] as Person | undefined) }));
  });

  toggle(person: Person | undefined) {
    if (person) this.svc.toggle(person.id);
  }

  pad(n: number) {
    return n.toString().padStart(2, '0');
  }
}
