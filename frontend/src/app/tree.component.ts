import { Component, computed, inject } from '@angular/core';
import { LightsService } from './lights.service';
import { Person } from './models';

// Disposizione delle 35 lampadine sull'albero, dall'alto verso il basso (3+4+5+6+8+9 = 35)
const ROWS = [3, 4, 5, 6, 8, 9];

interface Bulb { x: number; y: number; person: Person }

@Component({
  selector: 'app-tree',
  template: `
    <svg viewBox="0 0 400 480" role="img" aria-label="Albero di Natale">
      <defs>
        <filter id="glow" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <rect x="182" y="418" width="36" height="46" rx="3" fill="#5b3a22" />
      <polygon points="200,40 50,418 350,418" fill="#1f5133" />
      <polygon points="200,40 110,270 290,270" fill="#246039" />
      <polygon [attr.points]="star" fill="#e8b04a" filter="url(#glow)" />

      @for (b of bulbs(); track b.person.id) {
        <g class="bulb" (click)="svc.toggle(b.person.id)">
          <title>{{ b.person.name }} · LED {{ b.person.led }}</title>
          <circle
            [attr.cx]="b.x" [attr.cy]="b.y" r="11"
            [attr.fill]="b.person.on ? b.person.color : '#33463a'"
            [attr.filter]="b.person.on ? 'url(#glow)' : null"
            stroke="#0d1712" stroke-width="2" />
        </g>
      }
    </svg>
  `,
  styles: `
    svg { width: 100%; max-height: 78vh; display: block; }
    .bulb { cursor: pointer; }
    .bulb circle { transition: fill .25s; }
    .bulb:hover circle { stroke: #fff; }
  `,
})
export class TreeComponent {
  svc = inject(LightsService);

  readonly star = starPoints(200, 34, 22, 9);

  readonly bulbs = computed<Bulb[]>(() => {
    const people = [...this.svc.people()].sort((a, b) => a.led - b.led);
    const out: Bulb[] = [];
    let k = 0;
    ROWS.forEach((n, r) => {
      const y = 112 + r * 58;
      // larghezza dell'albero a quell'altezza, con distanza minima tra lampadine
      const half = Math.max(((y - 40) / 378) * 150 * 0.82, (n - 1) * 13);
      for (let j = 0; j < n && k < people.length; j++) {
        // a serpentina, come una ghirlanda vera
        const col = r % 2 === 0 ? j : n - 1 - j;
        const x = n === 1 ? 200 : 200 - half + (col * 2 * half) / (n - 1);
        out.push({ x, y, person: people[k++] });
      }
    });
    return out;
  });
}

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}
