import { Component, computed, inject, input } from '@angular/core';
import { LightsService } from '../../../core/lights.service';
import { Person } from '../../../core/models';

// L'albero è un albero (struttura dati) disegnato come un circuito stampato:
// la stella è la radice, sotto 6 livelli di palline collegate da piste PCB.
// Ogni pallina è una luce reale: la pallina k corrisponde al LED k della striscia.
// Le righe sono più lunghe in basso così la distanza tra le palline resta simile.
const ROOT = { x: 200, y: 66 };
const ROWS = [2, 3, 5, 6, 7, 9]; // 32 palline: una per persona (le scorta non vanno sull'albero IPM)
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
  templateUrl: './xmas-tree.component.html',
  styleUrl: './xmas-tree.component.scss',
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
  /** Pallina k ↔ k-esima persona (in ordine di LED). Le luci di scorta non vanno sull'albero IPM. */
  readonly baubles = computed(() => {
    const people = this.svc.byLed().filter((p) => p.dept !== 'scorta');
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
