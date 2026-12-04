import { Component } from '@angular/core';

// Pioggia di bit (con qualche fiocco di neve): valori fissi pseudo-casuali per non ricalcolarli a ogni render
const BITS = Array.from({ length: 40 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    char: i % 7 === 0 ? '❄' : r(7) > 0.5 ? '1' : '0',
    left: `${r(1) * 100}%`,
    size: `${10 + r(2) * 8}px`,
    duration: `${10 + r(3) * 12}s`,
    delay: `${-r(4) * 22}s`,
    opacity: 0.15 + r(5) * 0.4,
    drift: `${(r(6) - 0.5) * 40}px`,
  };
});

// Sfondo comune alle pagine: verde alpino, griglia tipo circuito, riflessi sfocati e pioggia di bit
@Component({
  selector: 'app-xmas-backdrop',
  templateUrl: './xmas-backdrop.component.html',
  styleUrl: './xmas-backdrop.component.scss',
})
export class XmasBackdropComponent {
  readonly bits = BITS;
}
