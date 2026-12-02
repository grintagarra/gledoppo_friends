import { Component, computed, inject, input } from '@angular/core';
import { LightsService } from './lights.service';
import { Person } from './models';

// L'albero è un albero (struttura dati) disegnato come un circuito stampato:
// la stella è la radice, sotto 6 livelli di palline collegate da piste PCB.
// Ogni pallina è una luce reale: la pallina k corrisponde al LED k della striscia.
// Le righe sono più lunghe in basso così la distanza tra le palline resta simile.
const ROOT = { x: 200, y: 66 };
const ROWS = [2, 5, 7, 10, 12, 14]; // 50 palline
const LEVEL_GAP = 62;
const HALF_WIDTH = 184;        // mezza larghezza dell'ultimo livello
const R = 10;                  // raggio delle palline
const BEND = 9;                // tratti verticali della pista prima e dopo la diagonale
// "NATALE" in binario, scritto lungo i fianchi dell'albero
const BINARY = 'NATALE'.split('').map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');

interface Slot { x: number; y: number; index: number }
interface Edge { d: string; delay: string; via: { x: number; y: number } }

@Component({
  selector: 'app-xmas-tree',
  template: `
    <svg viewBox="0 0 400 530" role="img" aria-label="Albero di Natale: ogni pallina è una luce dell'albero vero"
         class="block h-full w-full overflow-visible">
      <defs>
        <radialGradient id="xt-halo">
          <stop offset="0" stop-color="#f0d283" stop-opacity=".6" />
          <stop offset="1" stop-color="#f0d283" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="xt-shine" cx=".35" cy=".3" r=".7">
          <stop offset="0" stop-color="#fff" stop-opacity=".85" />
          <stop offset=".35" stop-color="#fff" stop-opacity=".12" />
          <stop offset="1" stop-color="#000" stop-opacity=".35" />
        </radialGradient>
        <linearGradient id="xt-scan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7fe0a8" stop-opacity="0" />
          <stop offset=".85" stop-color="#7fe0a8" stop-opacity=".22" />
          <stop offset="1" stop-color="#f0d283" stop-opacity=".7" />
        </linearGradient>
        <linearGradient id="xt-chip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2a050d" />
          <stop offset="1" stop-color="#5c0f1e" />
        </linearGradient>
        <clipPath id="xt-shape"><polygon [attr.points]="silhouette" /></clipPath>
        <path id="xt-left" d="M-14,452 L193,26" />
        <path id="xt-right" d="M207,26 L414,452" />
        <filter id="xt-glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="xt-bloom" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <!-- sagoma tratteggiata e scansione -->
      <polygon [attr.points]="silhouette" fill="#0f3d2b" fill-opacity=".35" stroke="#449570" stroke-opacity=".45"
               stroke-width="1" stroke-dasharray="2 5" />
      <g clip-path="url(#xt-shape)">
        @for (y of gridLines; track y) {
          <line x1="0" [attr.y1]="y" x2="400" [attr.y2]="y" stroke="#449570" stroke-opacity=".12" />
        }
        <rect x="0" y="-60" width="400" height="60" fill="url(#xt-scan)" class="scan motion-reduce:hidden" />
      </g>
      <text font-family="var(--font-mono)" font-size="7.5" fill="#74b593" opacity=".45" letter-spacing="1.2">
        <textPath href="#xt-left" startOffset="8%">{{ binary }}</textPath>
      </text>
      <text font-family="var(--font-mono)" font-size="7.5" fill="#74b593" opacity=".45" letter-spacing="1.2">
        <textPath href="#xt-right" startOffset="8%">{{ binary }}</textPath>
      </text>

      <!-- piste -->
      @for (e of edges; track $index) {
        <path [attr.d]="e.d" fill="none" stroke="#74b593" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round" />
        <circle [attr.cx]="e.via.x" [attr.cy]="e.via.y" r="2" fill="#051a12" stroke="#74b593" stroke-width="1" />
      }
      <!-- pacchetti di dati che scendono dalla radice alle foglie -->
      @for (e of edges; track $index) {
        <path [attr.d]="e.d" fill="none" stroke="#f0d283" stroke-width="2.6" stroke-linecap="round"
              pathLength="100" stroke-dasharray="10 200" filter="url(#xt-glow)"
              class="packet motion-reduce:hidden" [style.animation-delay]="e.delay" />
      }

      <!-- tronco: bus a 3 linee verso il chip -->
      @for (dx of [-10, 0, 10]; track dx) {
        <line [attr.x1]="200 + dx" y1="452" [attr.x2]="200 + dx" y2="476" stroke="#e6bd57" stroke-width="1.6" opacity=".8" />
      }
      <g>
        @for (i of pins; track i) {
          <rect [attr.x]="152 + i * 14" y="472" width="6" height="5" fill="#e6bd57" />
          <rect [attr.x]="152 + i * 14" y="509" width="6" height="5" fill="#e6bd57" />
        }
        <rect x="142" y="476" width="116" height="34" rx="4" fill="url(#xt-chip)" stroke="#e6bd57" stroke-width="1.4" />
        <circle cx="151" cy="485" r="2.2" fill="#e6bd57" />
        <text x="200" y="497" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700"
              fill="#f0d283" letter-spacing="2">XMAS·{{ yy }}</text>
      </g>

      <!-- palline = luci reali -->
      @for (b of baubles(); track b.index) {
        <g class="bauble" [class.is-fx]="fxActive() && b.person?.on" [class.is-dim]="b.dim" [style.animation-delay]="b.index * -0.12 + 's'"
           role="button" [attr.tabindex]="b.person && !b.dim ? 0 : -1"
           [attr.aria-label]="b.person ? b.person.name + (b.person.on ? ', accesa' : ', spenta') : null"
           (click)="toggle(b.person)" (keydown.enter)="toggle(b.person)" (keydown.space)="$event.preventDefault(); toggle(b.person)">
          <title>{{ b.person ? '#' + b.person.led + ' · ' + b.person.name + (b.person.on ? ' · accesa' : ' · spenta') : 'nessuna luce' }}</title>
          @if (b.person?.on) {
            <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="r + 6" [attr.fill]="b.person!.color" opacity=".55" filter="url(#xt-bloom)" />
          }
          <rect [attr.x]="b.x - 3.5" [attr.y]="b.y - r - 4.5" width="7" height="5.5" rx="1.2" fill="#d4a437" />
          <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="r"
                  [attr.fill]="b.person?.on ? b.person!.color : '#1d4232'"
                  [attr.stroke]="b.person?.on ? '#fbf3d9' : '#e6bd57'" [attr.stroke-opacity]="b.person?.on ? 0.7 : 0.65"
                  stroke-width="1.2" />
          <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="r" fill="url(#xt-shine)" pointer-events="none" />
        </g>
      }

      <!-- radice: stella con orbita -->
      <circle [attr.cx]="root.x" [attr.cy]="root.y" r="62" fill="url(#xt-halo)" class="animate-pulse motion-reduce:animate-none" />
      <g class="origin-center transform-fill animate-[spin_18s_linear_infinite] motion-reduce:animate-none">
        <circle [attr.cx]="root.x" [attr.cy]="root.y" r="36" fill="none" stroke="#f0d283" stroke-width="1" stroke-dasharray="3 6" opacity=".7" />
        <circle [attr.cx]="root.x + 36" [attr.cy]="root.y" r="2.5" fill="#fff3c4" />
      </g>
      <polygon [attr.points]="star" fill="#f0d283" fill-opacity=".18" stroke="#f0d283" stroke-width="2"
               stroke-linejoin="round" filter="url(#xt-glow)" />
      <polygon [attr.points]="innerStar" fill="#fff3c4" />
    </svg>
  `,
  styles: `
    :host { display: block; }
    .scan { animation: scan 4.5s linear infinite; }
    .packet { stroke-dashoffset: 10; animation: packet 3.6s ease-in infinite; }
    .bauble { cursor: pointer; transform-box: fill-box; transform-origin: center; transition: transform .2s ease-out; outline: none; }
    .bauble:hover, .bauble:focus-visible { transform: scale(1.15); }
    .bauble:active { transform: scale(.92); }
    /* palline di altri reparti quando la pagina ne mette in evidenza uno */
    .is-dim { opacity: .22; pointer-events: none; }
    /* con un effetto WLED attivo le palline accese cambiano colore a onda */
    .is-fx { animation: hue 4s linear infinite; }
    @keyframes scan { from { transform: translateY(40px); } to { transform: translateY(480px); } }
    @keyframes packet { 0% { stroke-dashoffset: 10; } 35%, 100% { stroke-dashoffset: -100; } }
    @keyframes hue { from { filter: hue-rotate(0deg); } to { filter: hue-rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .is-fx { animation: none; } }
  `,
})
export class XmasTreeComponent {
  private readonly svc = inject(LightsService);

  readonly root = ROOT;
  readonly r = R;
  readonly slots: Slot[] = [];
  readonly edges: Edge[] = [];
  readonly binary = BINARY;
  readonly yy = String(new Date().getFullYear()).slice(-2);
  readonly pins = Array.from({ length: 7 }, (_, i) => i);
  readonly gridLines = Array.from({ length: 40 }, (_, i) => 40 + i * 11);
  readonly silhouette = '200,20 -12,458 412,458';
  readonly star = starPoints(ROOT.x, ROOT.y, 25, 10);
  readonly innerStar = starPoints(ROOT.x, ROOT.y, 9, 4);

  /** Se impostato, solo le palline di questo reparto restano in evidenza e cliccabili */
  readonly dept = input<string>();

  readonly fxActive = computed(() => this.svc.effect().fx > 0);
  /** Pallina k ↔ persona sul LED k */
  readonly baubles = computed(() => {
    const people = this.svc.byLed();
    const dept = this.dept();
    return this.slots.map((s) => {
      const person = people[s.index] as Person | undefined;
      return { ...s, person, dim: !!dept && person?.dept !== dept };
    });
  });

  constructor() {
    let parents: { x: number; y: number; r: number }[] = [{ ...ROOT, r: 20 }];
    ROWS.forEach((count, l) => {
      const level = l + 1;
      const half = (HALF_WIDTH * level) / ROWS.length;
      const y = ROOT.y + level * LEVEL_GAP;
      const row = Array.from({ length: count }, (_, i) => ({ x: 200 - half + (i * 2 * half) / (count - 1), y, r: R }));

      row.forEach((child, i) => {
        const p = parents[Math.floor(((i + 0.5) * parents.length) / count)];
        // pista PCB: giù in verticale, diagonale, poi di nuovo in verticale fino al gancio della pallina
        const top = child.y - R - 4.5;
        const via = { x: child.x, y: top - BEND };
        this.edges.push({
          d: `M${p.x},${p.y + p.r} L${p.x},${p.y + p.r + BEND} L${via.x},${via.y} L${child.x},${top}`,
          delay: `${l * 0.5 + (i % 4) * 0.05}s`,
          via,
        });
        this.slots.push({ x: child.x, y: child.y, index: this.slots.length });
      });
      parents = row;
    });
  }

  toggle(person: Person | undefined) {
    if (person) this.svc.toggle(person.id);
  }
}

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}
