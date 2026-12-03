import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvatarComponent } from './avatar.component';
import { GrinchFaceComponent } from './grinch-face.component';
import { Pt, spread } from './home-ipm.component';
import { ItTeamBase } from './it-team';
import { Person } from './models';

// Reparto IT nello stile del template 4 (IPM): insegna da luna park bordeaux e oro, badge "backstage".
// Le lampadine dell'insegna "IT" sono le luci delle persone del reparto (una per persona).
const LETTERS: { d: string; pts: Pt[] }[] = [
  { d: 'M60 40V220', pts: [[60, 220], [60, 40]] },
  { d: 'M130 40H300', pts: [[130, 40], [300, 40]] },
  { d: 'M215 40V220', pts: [[215, 220], [215, 78]] }, // le lampadine del gambo partono sotto la barra
];

/** distribuisce n lampadine sui tratti dell'insegna in proporzione alla lunghezza */
function placeBulbs(n: number): Pt[] {
  if (!n) return [];
  const len = LETTERS.map((l) => Math.hypot(l.pts[1][0] - l.pts[0][0], l.pts[1][1] - l.pts[0][1]));
  const total = len.reduce((a, b) => a + b, 0);
  const counts = len.map((l) => Math.floor((n * l) / total));
  const rest = len.map((l, i) => [(n * l) / total - counts[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; counts.reduce((a, b) => a + b, 0) < n; k++) counts[rest[k % rest.length][1]]++;
  return LETTERS.flatMap((l, i) => {
    if (!counts[i]) return [];
    if (counts[i] === 1) return [[(l.pts[0][0] + l.pts[1][0]) / 2, (l.pts[0][1] + l.pts[1][1]) / 2] as Pt];
    return spread(l.pts, counts[i]);
  });
}

// Scheda da personaggio per ogni persona dell'IT: classe, superpotere e punto debole
interface Profile { classe: string; power: string; weakness: string }
const PROFILES: Record<string, Profile> = {
  'Macwell': { classe: 'Mago del Front-end', power: 'Fa scendere Babbo Natale dal camino senza perdere un frame', weakness: 'Internet Explorer (ancora incubi)' },
  'Giuseppe B.': { classe: 'Paladino di Java', power: 'Compila la lista dei regali in un solo build', weakness: '«E se lo riscrivessimo in JavaScript?»' },
  'Victor': { classe: 'Architetto dei Flussi', power: 'Porta i regali dal magazzino al camino senza un intoppo', weakness: 'I pennarelli della lavagna che non scrivono' },
  'Jessica': { classe: 'Stilista di Tailwind', power: 'Mette bg-gold su tutto, anche sul panettone', weakness: 'I CSS pieni di !important' },
  'Antonio': { classe: 'Stratega delle Priorità', power: 'Trasforma il caos in una to-do list ordinata', weakness: 'Le richieste «per ieri»' },
  'Harold': { classe: 'Guardiano dell’Igiene', power: 'Nessun elfo tocca un regalo senza sapone', weakness: 'Le tastiere condivise' },
  'Giuseppe P.': { classe: 'Domatore di LLM', power: 'Fa scrivere le letterine a Babbo Natale ai modelli', weakness: 'Le allucinazioni (dei modelli, si spera)' },
  'Alessandro G.': { classe: 'Bob Aggiustatutto', power: 'Ripara slitta, router e stampante (quasi sempre)', weakness: 'La stampante. Sempre la stampante.' },
  'Claudia': { classe: 'Custode del CRM', power: 'Ogni letterina ha il suo ticket, nessuna si perde', weakness: 'I contatti duplicati' },
  'Davide': { classe: 'Signore dei Server', power: 'Tiene accesi i server anche al Polo Nord', weakness: 'Il «riavvio veloce» del venerdì alle 18' },
};
// per chi non è nell'elenco: scheda generica
function profileOf(name: string): Profile {
  return PROFILES[name] ?? {
    classe: 'Eroe dell’IT',
    power: 'Risolve problemi che gli altri non sapevano di avere',
    weakness: 'Le password scritte sui post-it',
  };
}

// Scene della regia luci: patch da applicare alla persona k di n (in ordine di LED)
type SceneId = 'tutti' | 'ipm' | 'natale' | 'onda' | 'sipario';
const hsl = (h: number, s: number, l: number) => {
  const f = (n: number) => {
    const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};
const VIVID = ['#ff2d55', '#ffcc00', '#00e676', '#00b0ff', '#d500f9'];
const SCENES: { id: SceneId; name: string; hint: string; preview: string[]; log: string; done: string;
                patch: (p: Person, k: number, n: number) => Partial<Pick<Person, 'on' | 'color'>> }[] = [
  { id: 'tutti', name: 'Tutti in scena', hint: 'azzera e accende tutti a colori vivaci', preview: VIVID,
    log: 'Si riparte da zero…', done: '✓ Tutto il reparto è in scena', patch: (_p, k) => ({ on: true, color: VIVID[k % VIVID.length] }) },
  { id: 'ipm', name: 'Colori IPM', hint: 'bordeaux e oro alternati', preview: ['#a8283d', '#f0d283', '#a8283d', '#f0d283'],
    log: 'Bordeaux, oro, bordeaux, oro…', done: '✓ Il reparto veste IPM', patch: (_p, k) => ({ on: true, color: k % 2 ? '#f0d283' : '#a8283d' }) },
  { id: 'natale', name: 'Natale', hint: 'rosso, verde e bianco caldo', preview: ['#ff1a1a', '#00e64d', '#fff1d6', '#ff1a1a', '#00e64d'],
    log: 'Arriva lo spirito natalizio…', done: '✓ Buon Natale dal reparto IT', patch: (_p, k) => ({ on: true, color: ['#ff1a1a', '#00e64d', '#fff1d6'][k % 3] }) },
  { id: 'onda', name: 'Onda', hint: 'dal fucsia all’azzurro, in sequenza', preview: ['#ff00cc', '#aa00ff', '#2962ff', '#00e5ff'],
    log: 'Parte l’onda…', done: '✓ Onda completata', patch: (_p, k, n) => ({ on: true, color: hsl(310 - (n > 1 ? k / (n - 1) : 0) * 125, 1, 0.5) }) },
  { id: 'sipario', name: 'Sipario', hint: 'spegne tutti, uno alla volta', preview: ['#4a2a30', '#4a2a30', '#4a2a30', '#4a2a30'],
    log: 'Cala il sipario…', done: '✓ Sipario chiuso. Applausi.', patch: () => ({ on: false }) },
];

const CONFETTI = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`, delay: `${(i % 5) * 0.06}s`, color: ['#f0d283', '#a8283d', '#7fe0a8', '#fbf3d9'][i % 4], rot: `${(i * 53) % 360}deg`,
}));

const SPARKS = Array.from({ length: 30 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 33.71 + n * 19.19) * 1e4) % 1 + 1) % 1;
  return { left: `${r(1) * 100}%`, size: `${2 + r(2) * 4}px`, duration: `${9 + r(3) * 12}s`, delay: `${-r(4) * 20}s`, drift: `${(r(5) - 0.5) * 80}px` };
});

@Component({
  selector: 'app-it-ipm',
  imports: [RouterLink, AvatarComponent, GrinchFaceComponent],
  template: `
    <div class="ipm relative isolate min-h-dvh overflow-hidden text-[#fbf3d9]">
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10">
        <div class="beam beam-l"></div>
        <div class="beam beam-r"></div>
        <div class="absolute left-1/2 top-[8%] h-[380px] w-[min(90vw,700px)] -translate-x-1/2 rounded-full bg-[#8e1b31]/35 blur-[90px]"></div>
      </div>
      <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden motion-reduce:hidden">
        @for (s of sparks; track $index) {
          <span class="animate-snow absolute -top-4 rounded-full bg-[#f0d283]"
                [style.left]="s.left" [style.width]="s.size" [style.height]="s.size" [style.opacity]=".55"
                [style.animation-duration]="s.duration" [style.animation-delay]="s.delay" [style.--drift]="s.drift"></span>
        }
      </div>

      <main class="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6">
        <nav class="flex items-center justify-between text-sm">
          <a routerLink="/template/4"
             class="rounded-full border border-[#d4a437]/40 bg-[#4f0b19]/70 px-4 py-1.5 font-semibold text-[#f6e4ad] transition hover:border-[#f0d283] hover:bg-[#7a1426]">
            ← IPM
          </a>
          <span class="flex items-center gap-2 rounded-full border border-[#d4a437]/30 bg-[#1c0a10]/80 px-4 py-1.5 text-xs text-[#f6e4ad]">
            <span class="size-2 rounded-full" [class]="online() ? 'bg-[#7fe0a8] shadow-[0_0_8px_#7fe0a8]' : 'bg-[#c94a5c]'"></span>
            {{ online() ? 'Insegna collegata' : 'Insegna non raggiungibile' }}
          </span>
        </nav>

        <!-- insegna IT: una lampadina per persona -->
        <header class="mt-4 flex flex-col items-center text-center">
          <p class="font-script text-3xl text-[#f0d283] sm:text-4xl">Il reparto</p>
          <svg viewBox="0 0 360 270" role="img" aria-label="Insegna IT: ogni lampadina è la luce di una persona del reparto"
               class="mt-1 block w-full max-w-sm overflow-visible sm:max-w-md">
            <defs>
              <linearGradient id="itp-face" gradientUnits="userSpaceOnUse" x1="0" y1="12" x2="0" y2="248">
                <stop offset="0" stop-color="#a8283d" />
                <stop offset=".55" stop-color="#7a1426" />
                <stop offset="1" stop-color="#4f0b19" />
              </linearGradient>
              <radialGradient id="itp-glass" cx=".35" cy=".3" r=".75">
                <stop offset="0" stop-color="#fff" stop-opacity=".9" />
                <stop offset=".3" stop-color="#fff" stop-opacity=".15" />
                <stop offset="1" stop-color="#000" stop-opacity=".35" />
              </radialGradient>
              <filter id="itp-bloom" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="7" /></filter>
            </defs>
            @for (l of letters; track $index) {
              <path [attr.d]="l.d" transform="translate(9 11)" fill="none" stroke="#2a050d" stroke-width="56" />
            }
            @for (l of letters; track $index) {
              <path [attr.d]="l.d" fill="none" stroke="#d4a437" stroke-width="58" />
            }
            @for (l of letters; track $index) {
              <path [attr.d]="l.d" fill="none" stroke="url(#itp-face)" stroke-width="51" />
            }
            @for (l of letters; track $index) {
              <path [attr.d]="l.d" fill="none" stroke="#3d0812" stroke-width="26" stroke-linecap="round" opacity=".55" />
            }
            @for (b of bulbs(); track b.person.id) {
              <g class="bulb" [class.is-on]="b.person.on" [class.is-picked]="spot() === b.person.id" [style.animation-delay]="$index * -0.21 + 's'"
                 role="button" tabindex="0" [attr.aria-label]="b.person.name + (b.person.on ? ', in scena' : ', dietro le quinte')"
                 (click)="svc.toggle(b.person.id)" (keydown.enter)="svc.toggle(b.person.id)"
                 (keydown.space)="$event.preventDefault(); svc.toggle(b.person.id)">
                <title>{{ b.person.name }}{{ b.person.on ? ' · in scena' : ' · dietro le quinte' }}</title>
                @if (b.person.on) {
                  <circle [attr.cx]="b.x" [attr.cy]="b.y" r="17" [attr.fill]="b.person.color" opacity=".8" filter="url(#itp-bloom)" />
                }
                @if (spot() === b.person.id) {
                  <circle [attr.cx]="b.x" [attr.cy]="b.y" r="18" fill="none" stroke="#fff3c4" stroke-width="3" class="spot-ring" />
                }
                <circle [attr.cx]="b.x" [attr.cy]="b.y" r="11" fill="#2a050d" stroke="#d4a437" stroke-width="2" />
                <circle [attr.cx]="b.x" [attr.cy]="b.y" r="8.5" [attr.fill]="b.person.on ? b.person.color : '#1f3516'" />
                @if (!b.person.on) {
                  <g [attr.transform]="'translate(' + b.x + ' ' + (b.y + 0.5) + ') scale(.36)'" pointer-events="none"><g appGrinchFace class="grinch-pop" /></g>
                }
                <circle [attr.cx]="b.x" [attr.cy]="b.y" r="8.5" fill="url(#itp-glass)" pointer-events="none" />
              </g>
            }
          </svg>
          <h1 class="mt-3 font-serif text-3xl font-semibold italic text-[#f6e4ad] sm:text-4xl">Il team che tiene accese le luci</h1>
          <p class="mt-2 max-w-xl text-sm text-[#e7a3ad] sm:text-base">
            Anche quelle vere. Ogni lampadina dell'insegna è un supereroe del reparto: toccala e lo mandi in scena.
          </p>
          <p class="mt-1 text-xs text-[#f6e4ad]/60">Nessun supereroe è stato riavviato durante la realizzazione di questa pagina.</p>
        </header>

        <!-- regia luci: scene che cambiano davvero le luci del reparto sull'albero -->
        <section class="marquee relative mt-7 overflow-hidden rounded-2xl border-2 border-[#d4a437] bg-[#16060a] px-4 pb-5 pt-4"
                 aria-labelledby="regia-it">
          <div class="pointer-events-none absolute inset-x-3 top-1 flex justify-between" aria-hidden="true">
            @for (d of frame; track d) { <span class="mini size-1.5 rounded-full bg-[#f0d283]" [style.animation-delay]="d * 0.12 + 's'"></span> }
          </div>
          <div class="pointer-events-none absolute inset-x-3 bottom-1 flex justify-between" aria-hidden="true">
            @for (d of frame; track d) { <span class="mini size-1.5 rounded-full bg-[#f0d283]" [style.animation-delay]="-d * 0.12 + 's'"></span> }
          </div>

          <p id="regia-it" class="text-center text-[10px] font-black uppercase tracking-[0.35em] text-[#e7a3ad]">
            Regia luci · {{ onStage().length }} su {{ people().length }} in scena
          </p>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            @for (sc of scenes; track sc.id) {
              <button type="button" (click)="playScene(sc.id)" [disabled]="!!playing() || !people().length || !svc.wsConnected()"
                      class="scene group relative flex flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-2 pb-3 pt-4 transition active:scale-95 disabled:cursor-not-allowed"
                      [class]="playing() === sc.id ? 'border-[#f0d283] bg-[#4f0b19] shadow-[0_0_18px_rgba(240,210,131,.35)]'
                                                   : 'border-[#d4a437]/35 bg-[#1c0a10] hover:border-[#f0d283] disabled:opacity-50'">
                <span class="absolute inset-x-0 top-0 h-1" [style.background]="'linear-gradient(90deg,' + sc.preview.join(',') + ')'"
                      [style.box-shadow]="sc.id === 'sipario' ? null : '0 0 12px ' + sc.preview[0]" aria-hidden="true"></span>
                <span class="flex gap-1.5" aria-hidden="true">
                  @for (c of sc.preview; track $index) {
                    <span class="size-3 rounded-full" [style.background]="c" [style.box-shadow]="sc.id === 'sipario' ? null : '0 0 8px ' + c"
                          [class.chase]="playing() === sc.id" [style.animation-delay]="$index * 0.12 + 's'"></span>
                  }
                </span>
                <span class="font-serif text-lg font-bold italic leading-none text-[#f6e4ad]">{{ sc.name }}</span>
                <span class="text-[10px] leading-tight text-[#e7a3ad]">{{ sc.hint }}</span>
              </button>
            }
          </div>
          <div class="mt-3 flex min-h-7 items-center justify-center gap-3 text-xs">
            <span class="italic text-[#f0d283]" aria-live="polite">{{ sceneLog() }}</span>
            @if (savedColors() && !playing()) {
              <button type="button" (click)="restoreColors()" [disabled]="!svc.wsConnected()"
                      class="rounded-full border border-[#d4a437]/50 px-3 py-1 font-bold text-[#f6e4ad] transition hover:border-[#f0d283] disabled:opacity-50">
                ↺ Colori originali
              </button>
            }
          </div>
        </section>

        <section class="mt-5 flex flex-col items-center gap-2">
          <button type="button" (click)="reboot()" [disabled]="rebooting() || !people().length || !svc.wsConnected()"
                  class="flex items-center gap-2 rounded-full bg-linear-to-b from-[#f0d283] to-[#d4a437] px-6 py-2.5 text-sm font-black text-[#2a050d]
                         shadow-[0_0_22px_rgba(230,189,87,.45)] transition active:scale-95 disabled:opacity-40">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" class="size-4" [class.animate-spin]="rebooting()">
              <path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" />
            </svg>
            {{ rebooting() ? 'Riavvio in corso…' : 'Spegni e riaccendi l’insegna' }}
          </button>
          <p class="h-5 text-sm italic text-[#f0d283]" aria-live="polite">{{ rebootLog() }}</p>
        </section>

        <!-- minigioco in piccolo: la ruota del panettone -->
        <section class="mx-auto mt-1 flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border border-dashed border-[#d4a437]/50
                        bg-[#1c0a10]/90 py-2 pl-3 pr-2 backdrop-blur"
                 title="Decide l'insegna. Il verdetto è insindacabile (salvo ricorso al TAR del Polo Nord).">
          <svg viewBox="0 0 64 64" class="-my-3 size-14 shrink-0 drop-shadow-[0_4px_6px_rgba(0,0,0,.5)]" [class.panettone-spin]="spinning()" aria-hidden="true">
            <defs>
              <linearGradient id="pnt-dome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#e3a24a" /><stop offset=".6" stop-color="#b8692a" /><stop offset="1" stop-color="#7a3f14" />
              </linearGradient>
              <linearGradient id="pnt-paper" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#5c0f1e" /><stop offset=".5" stop-color="#a8283d" /><stop offset="1" stop-color="#5c0f1e" />
              </linearGradient>
            </defs>
            <ellipse cx="32" cy="59" rx="21" ry="3" fill="#000" opacity=".35" />
            <!-- pirottino di carta con le pieghe -->
            <path d="M13 33 L15 57 Q32 60 49 57 L51 33 Z" fill="url(#pnt-paper)" />
            @for (x of [19, 25, 32, 39, 45]; track x) { <line [attr.x1]="x" y1="35" [attr.x2]="x" y2="57.5" stroke="#3d0812" stroke-width="1" opacity=".6" /> }
            <rect x="13.4" y="42" width="37.2" height="5" fill="#d4a437" />
            <path d="M29 44.5 l-5 -3.5 v7 z M35 44.5 l5 -3.5 v7 z" fill="#f0d283" />
            <circle cx="32" cy="44.5" r="2.2" fill="#f0d283" stroke="#7a4210" stroke-width=".6" />
            <!-- cupola che sborda dal pirottino -->
            <path d="M9 35 Q8 9 32 7 Q56 9 55 35 Q32 39 9 35 Z" fill="url(#pnt-dome)" />
            <path d="M22 14 Q32 22 42 14 M32 9 Q31 20 33 29" fill="none" stroke="#6b3410" stroke-width="1.6" stroke-linecap="round" opacity=".7" />
            <path d="M15 22 Q20 12 30 10" fill="none" stroke="#fff3c4" stroke-width="2" stroke-linecap="round" opacity=".45" />
            @for (u of [[18, 27], [26, 31], [40, 30], [46, 24], [37, 23], [24, 20]]; track $index) {
              <ellipse [attr.cx]="u[0]" [attr.cy]="u[1]" rx="1.6" ry="1.2" fill="#3b1206" />
            }
            @for (z of [[20, 16], [44, 17], [30, 25], [48, 30], [14, 30]]; track $index) {
              <circle [attr.cx]="z[0]" [attr.cy]="z[1]" r=".9" fill="#fffbe8" />
            }
          </svg>
          <span class="font-serif text-xl font-bold leading-tight text-[#fbf3d9] sm:text-2xl">Chi offre il panettone?</span>
          <span class="min-w-0 truncate font-serif text-lg font-bold" aria-live="polite"
                [class]="winner() ? 'winner text-[#f0d283]' : 'text-[#f6e4ad]/80'">
            @if (spinning()) { {{ spotName() }}… }
            @else if (winner(); as w) { 🎉 {{ w }}! }
          </span>
          <button type="button" (click)="spin()" [disabled]="spinning() || people().length < 2"
                  class="wobble rounded-full bg-linear-to-b from-[#f0d283] to-[#d4a437] px-4 py-1.5 text-sm font-black text-[#2a050d]
                         shadow-[0_0_12px_rgba(230,189,87,.4)] transition active:scale-95 disabled:opacity-50">
            {{ spinning() ? 'Gira…' : winner() ? 'Rigira 🎲' : 'Gira 🎲' }}
          </button>
        </section>

        <!-- pass "backstage" delle persone -->
        <h2 class="mt-6 text-center font-script text-4xl text-[#f0d283]">Il cast</h2>
        <section class="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Persone del reparto IT">
          @for (p of cards(); track p.id; let i = $index) {
            <article class="pass relative flex flex-col overflow-hidden rounded-2xl border-2 bg-linear-to-b from-[#2c0d16] to-[#16060a] shadow-xl shadow-black/50"
                     [class]="p.on ? 'border-[#f0d283]' : 'border-[#d4a437]/35'" [class.is-winner]="winnerId() === p.id"
                     [style.box-shadow]="p.on ? '0 0 32px ' + p.color + '55' : null">
              @if (winnerId() === p.id) {
                <span class="crown absolute right-3 top-9 z-10 rotate-12 text-3xl" aria-hidden="true">👑</span>
              }
              @if (party() === p.id) {
                <div class="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
                  @for (c of confetti; track $index) {
                    <span class="confetto absolute top-1/2 h-2.5 w-1.5 rounded-sm" [style.left]="c.left" [style.background]="c.color"
                          [style.animation-delay]="c.delay" [style.--rot]="c.rot"></span>
                  }
                </div>
              }
              <!-- testata con lampadine da insegna -->
              <div class="relative bg-linear-to-r from-[#7a1426] via-[#a8283d] to-[#7a1426] px-4 pb-2 pt-3 text-center">
                <span class="absolute left-1/2 top-1.5 h-1.5 w-10 -translate-x-1/2 rounded-full bg-[#16060a]" aria-hidden="true"></span>
                <p class="mt-1 text-[10px] font-black uppercase tracking-[0.3em] text-[#f6e4ad]">Backstage pass · IT</p>
                <div class="mt-1.5 flex justify-between" aria-hidden="true">
                  @for (d of dots; track d) {
                    <span class="mini size-2 rounded-full" [style.background]="p.on ? p.color : '#4a2a30'"
                          [style.box-shadow]="p.on ? '0 0 6px ' + p.color : null" [style.animation-delay]="d * 0.15 + 's'"></span>
                  }
                </div>
              </div>

              <div class="flex gap-3 p-4">
                @if (p.on) {
                  <app-avatar [avatar]="p.avatar" [color]="p.color" class="hop size-20 shrink-0 rounded-full ring-2 ring-[#f0d283] ring-offset-2 ring-offset-[#2c0d16] transition" />
                } @else {
                  <!-- luce spenta: al posto dell'avatar spunta il Grinch -->
                  <div class="hop grinch-pop grid size-20 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_50%_40%,#24401a,#0f1c0b)]
                              ring-2 ring-[#5a9e35]/70 ring-offset-2 ring-offset-[#2c0d16]"
                       [title]="'Il Grinch ha spento la luce di ' + p.name">
                    <svg viewBox="-25 -20 50 38" class="w-16"><g appGrinchFace class="grinch-pop" /></svg>
                  </div>
                }
                <div class="min-w-0 flex-1">
                  <h3 class="truncate font-serif text-2xl font-bold leading-tight" [class]="p.on ? 'text-[#f0d283]' : 'text-[#f6e4ad]'">{{ p.name }}</h3>
                  <p class="text-[11px] text-[#e7a3ad]">pass n° {{ pad(i + 1) }} · accesso <b class="text-[#f6e4ad]">{{ p.clearance }}</b></p>
                  <p class="mt-1.5 flex items-center gap-1.5 text-xs" [class]="p.on ? 'text-[#7fe0a8]' : 'text-[#e7a3ad]/80'">
                    <span class="size-2 rounded-full" [class]="p.on ? 'bg-[#7fe0a8] shadow-[0_0_6px_#7fe0a8]' : 'bg-[#e7a3ad]/50'"></span>
                    {{ p.on ? 'In scena · disponibile' : 'Dietro le quinte · ' + p.offline }}
                  </p>
                </div>
              </div>

              <!-- classe da gioco di ruolo -->
              <div class="mx-4 rounded-xl bg-[#d4a437]/15 px-3 py-1.5">
                <span class="block truncate text-xs font-black uppercase tracking-wider text-[#f0d283]">⚔ {{ p.profile.classe }}</span>
              </div>

              @if (p.desc) {
                <p class="mt-3 px-4 font-serif text-[17px] italic leading-snug text-[#fbf3d9]/90">“{{ p.desc }}”</p>
              }


              <dl class="mx-4 mb-4 mt-3 grid gap-1.5 text-xs">
                <div class="flex gap-2 rounded-xl border border-[#7fe0a8]/25 bg-[#7fe0a8]/5 px-3 py-2">
                  <dt class="shrink-0" title="Superpotere">✨</dt><dd class="text-[#f6e4ad]"><b class="text-[#7fe0a8]">Superpotere:</b> {{ p.profile.power }}</dd>
                </div>
                <div class="flex gap-2 rounded-xl border border-[#ff8a9a]/25 bg-[#ff8a9a]/5 px-3 py-2">
                  <dt class="shrink-0" title="Kryptonite">☠️</dt><dd class="text-[#f6e4ad]"><b class="text-[#ff8a9a]">Kryptonite:</b> {{ p.profile.weakness }}</dd>
                </div>
              </dl>

              <div class="mt-auto flex items-center gap-3 border-t border-dashed border-[#d4a437]/30 px-4 py-3">
                <span class="text-[11px] text-[#e7a3ad]">LED #{{ p.led }}</span>
                <label class="relative ml-auto block size-9 shrink-0 cursor-pointer" [title]="'Scegli il colore di ' + p.name">
                  <span class="absolute inset-0 rounded-full border-2 border-[#d4a437] transition"
                        [style.background]="'radial-gradient(circle at 35% 30%, #ffffffcc, ' + p.color + ' 40%, #000000aa)'"
                        [style.box-shadow]="p.on ? '0 0 14px ' + p.color : 'none'"></span>
                  <input type="color" [value]="p.color" (change)="svc.update(p.id, { color: $any($event.target).value })"
                         class="absolute inset-0 size-full cursor-pointer opacity-0" [attr.aria-label]="'Colore di ' + p.name" />
                </label>
                <button type="button" (click)="toggleCard(p)" [attr.aria-pressed]="p.on"
                        [attr.aria-label]="(p.on ? 'Spegni la luce di ' : 'Accendi la luce di ') + p.name"
                        class="rounded-full px-4 py-2 text-xs font-bold transition active:scale-95"
                        [class]="p.on
                          ? 'border border-[#d4a437]/60 bg-[#4f0b19] text-[#f6e4ad] hover:bg-[#6d1224]'
                          : 'bg-linear-to-b from-[#f0d283] to-[#d4a437] text-[#2a050d] shadow-[0_0_14px_rgba(230,189,87,.4)]'">
                  {{ p.on ? 'Esci di scena' : 'Entra in scena ✦' }}
                </button>
              </div>
            </article>
          } @empty {
            <div class="rounded-2xl border-2 border-dashed border-[#d4a437]/40 bg-[#1c0a10]/80 p-8 text-center sm:col-span-2 lg:col-span-3">
              <p class="text-sm font-bold tracking-widest text-[#f0d283]">404 · CAST NOT FOUND</p>
              <p class="mt-2 font-serif text-2xl italic text-[#f6e4ad]">Il reparto IT è in tournée al Polo Nord</p>
              <p class="mx-auto mt-2 max-w-md text-sm text-[#e7a3ad]">
                Nessuna luce è ancora assegnata all'IT: assegnala da «Luci &amp; effetti → Luci» scegliendo il reparto IT,
                oppure importa l'elenco con <code class="text-[#f0d283]">scripts/import-persone.js</code>.
              </p>
            </div>
          }
        </section>

        <!-- FAQ dell'helpdesk -->
        <section class="mx-auto mt-12 w-full max-w-3xl" aria-labelledby="faq-it-ipm">
          <h2 id="faq-it-ipm" class="text-center font-script text-4xl text-[#f0d283]">Domande frequenti all'helpdesk</h2>
          <div class="mt-4 flex flex-col gap-2">
            @for (f of faq; track f.q) {
              <details class="group rounded-2xl border border-[#d4a437]/30 bg-[#1c0a10]/80 px-5 py-3 backdrop-blur open:border-[#f0d283]/70">
                <summary class="flex cursor-pointer list-none items-center justify-between gap-3 font-serif text-xl font-semibold text-[#f6e4ad]">
                  {{ f.q }}
                  <span class="grid size-6 shrink-0 place-items-center rounded-full bg-[#d4a437] text-sm font-black text-[#2a050d] transition group-open:rotate-45">+</span>
                </summary>
                <p class="mt-1.5 text-sm text-[#e7a3ad]">{{ f.a }}</p>
              </details>
            }
          </div>
          <p class="mt-7 text-center text-xs italic text-[#e7a3ad]/80">
            SLA garantito: risposta entro 24 ore lavorative (di Babbo Natale). Nessun elfo è stato riavviato durante la realizzazione di questa pagina.
          </p>
        </section>
      </main>
    </div>
  `,
  styles: `
    :host { display: block; }
    .ipm { background: radial-gradient(ellipse at 50% 20%, #2c0d16 0%, #160609 55%, #0b0305 100%); font-family: system-ui, sans-serif; }
    .beam { position: absolute; top: -10%; width: 38vw; height: 120%; opacity: .16; filter: blur(6px);
            background: linear-gradient(to bottom, #f6e4ad, transparent 80%); clip-path: polygon(48% 0, 52% 0, 100% 100%, 0 100%); }
    .beam-l { left: 2%; transform-origin: 50% 0; animation: sweep 9s ease-in-out infinite alternate; }
    .beam-r { right: 2%; transform-origin: 50% 0; animation: sweep 11s ease-in-out infinite alternate-reverse; }
    @keyframes sweep { from { transform: rotate(-24deg); } to { transform: rotate(24deg); } }

    .bulb { cursor: pointer; transform-box: fill-box; transform-origin: center; transition: transform .2s ease-out; outline: none; }
    .bulb:hover, .bulb:focus-visible { transform: scale(1.25); }
    .bulb:active { transform: scale(.9); }
    .is-on { animation: flicker 3s ease-in-out infinite; }
    @keyframes flicker { 0%, 47%, 53%, 100% { opacity: 1; } 50% { opacity: .75; } }

    /* il pass dondola appeso al cordino; le lampadine della testata fanno il "chase" */
    .pass { transform-origin: 50% -20px; }
    .pass:hover { animation: swing 1.4s ease-in-out; }
    @keyframes swing { 20% { transform: rotate(2deg); } 45% { transform: rotate(-1.5deg); } 70% { transform: rotate(.8deg); } 100% { transform: rotate(0); } }
    .mini { animation: chase 1.5s steps(1) infinite; }
    @keyframes chase { 50% { opacity: .35; } }
    .marquee { box-shadow: inset 0 0 24px #000, 0 0 24px rgba(212,164,55,.25); }
    .chase { animation: chase .6s steps(1) infinite; }
    .grinch-pop { animation: grinch-pop .45s cubic-bezier(.3,1.6,.5,1); transform-box: fill-box; transform-origin: center; }
    @keyframes grinch-pop { from { transform: scale(0) rotate(-20deg); opacity: 0; } }
    .panettone-spin { animation: wobble .35s ease-in-out infinite; }

    /* più giocoso: avatar che saltella, coriandoli, vincitore della ruota */
    .hop { transition: transform .2s; }
    .pass:hover .hop { animation: hop .6s ease-out; }
    @keyframes hop { 30% { transform: translateY(-10px) rotate(-6deg); } 60% { transform: translateY(0) rotate(4deg); } 80% { transform: translateY(-3px); } }
    .confetto { animation: confetto 1.1s ease-out forwards; opacity: 0; }
    @keyframes confetto { 0% { opacity: 1; transform: translateY(0) rotate(0); } 100% { opacity: 0; transform: translateY(-160px) rotate(var(--rot)); } }
    .is-winner { animation: winner 1s ease-in-out infinite alternate; }
    @keyframes winner { to { box-shadow: 0 0 40px #f0d283; } }
    .crown { animation: crown 1.2s ease-in-out infinite alternate; }
    @keyframes crown { to { transform: rotate(-8deg) translateY(-4px); } }
    .winner { animation: pop .5s cubic-bezier(.2,.9,.3,1.6); }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } }
    .wobble:hover:not(:disabled) { animation: wobble .5s ease-in-out; }
    @keyframes wobble { 25% { transform: rotate(-4deg); } 75% { transform: rotate(4deg); } }
    .is-picked { transform: scale(1.35); }
    .spot-ring { animation: ring .5s ease-out infinite alternate; }
    @keyframes ring { to { stroke-opacity: .2; } }

    @media (prefers-reduced-motion: reduce) {
      .beam, .is-on, .mini, .pass:hover, .pass:hover .hop, .chase, .panettone-spin, .grinch-pop, .confetto, .is-winner, .crown, .winner, .wobble:hover, .spot-ring { animation: none; }
    }
  `,
})
export class ItIpmComponent extends ItTeamBase {
  readonly letters = LETTERS;
  readonly sparks = SPARKS;
  readonly dots = Array.from({ length: 12 }, (_, i) => i);

  readonly confetti = CONFETTI;
  readonly party = signal<number | null>(null);
  readonly spinning = signal(false);
  readonly spot = signal<number | null>(null);
  readonly winnerId = signal<number | null>(null);
  readonly spotName = computed(() => this.people().find((p) => p.id === this.spot())?.name ?? '');
  readonly winner = computed(() => this.people().find((p) => p.id === this.winnerId())?.name ?? '');

  /** Badge con scheda da personaggio */
  readonly cards = computed(() =>
    this.badges().map((p) => ({ ...p, profile: profileOf(p.name) })),
  );

  /** Regia luci: ogni scena accende le luci del reparto una dopo l'altra, sull'albero vero */
  readonly onStage = computed(() => this.people().filter((p) => p.on));
  readonly frame = Array.from({ length: 24 }, (_, i) => i);
  readonly scenes = SCENES;
  readonly playing = signal<SceneId | null>(null);
  readonly sceneLog = signal('');
  /** colori di prima della prima scena, per poterli rimettere (restano solo finché la pagina è aperta) */
  readonly savedColors = signal<Map<number, string> | null>(null);

  playScene(id: SceneId) {
    const team = this.people();
    if (!team.length || this.playing()) return;
    if (!this.savedColors() && id !== 'sipario') this.savedColors.set(new Map(team.map((p) => [p.id, p.color])));
    const scene = SCENES.find((s) => s.id === id)!;
    this.playing.set(id);
    this.sceneLog.set(scene.log);
    team.forEach((p, k) => setTimeout(() => this.svc.update(p.id, scene.patch(p, k, team.length)), k * 140));
    setTimeout(() => {
      this.playing.set(null);
      this.sceneLog.set(scene.done);
      setTimeout(() => this.sceneLog() === scene.done && this.sceneLog.set(''), 3500);
    }, team.length * 140 + 300);
  }

  restoreColors() {
    const saved = this.savedColors();
    if (!saved) return;
    this.people().forEach((p) => saved.has(p.id) && saved.get(p.id) !== p.color && this.svc.update(p.id, { color: saved.get(p.id)! }));
    this.savedColors.set(null);
    this.sceneLog.set('Colori originali ripristinati');
  }

  /** Accende/spegne; se si accende, festa di coriandoli sul badge */
  toggleCard(p: Person) {
    if (!p.on) {
      this.party.set(p.id);
      setTimeout(() => this.party() === p.id && this.party.set(null), 1200);
    }
    this.svc.toggle(p.id);
  }

  /** La ruota del panettone: scorre tra le lampadine rallentando, poi sceglie. Solo grafica, le luci vere non cambiano. */
  spin() {
    const team = this.people();
    if (team.length < 2 || this.spinning()) return;
    this.spinning.set(true);
    this.winnerId.set(null);
    const steps = 18 + Math.floor(Math.random() * team.length);
    let i = Math.floor(Math.random() * team.length);
    const tick = (k: number) => {
      i = (i + 1) % team.length;
      this.spot.set(team[i].id);
      if (k >= steps) {
        this.spinning.set(false);
        this.winnerId.set(team[i].id);
        setTimeout(() => this.spot.set(null), 2500);
        return;
      }
      setTimeout(() => tick(k + 1), 60 + k * k * 1.1);
    };
    tick(0);
  }

  /** Lampadina k dell'insegna ↔ k-esima persona dell'IT (in ordine di LED) */
  readonly bulbs = computed(() => {
    const team: Person[] = this.people();
    return placeBulbs(team.length).map(([x, y], k) => ({ x, y, person: team[k] }));
  });
}
