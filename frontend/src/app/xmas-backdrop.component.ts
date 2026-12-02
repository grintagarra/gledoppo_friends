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
  template: `
    <div class="relative isolate min-h-dvh overflow-hidden bg-alpine-950 text-gold-100
                bg-[radial-gradient(ellipse_at_50%_45%,var(--color-alpine-700)_0%,var(--color-alpine-900)_45%,var(--color-alpine-950)_78%)]">

      <!-- griglia a puntini tipo circuito + riflessi sfocati -->
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10">
        <div class="absolute inset-0 opacity-25 bg-[radial-gradient(var(--color-alpine-300)_1px,transparent_1px)] bg-size-[22px_22px]
                    mask-[radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"></div>
        <div class="absolute -left-24 top-1/3 size-72 rounded-full bg-burgundy-600/30 blur-3xl"></div>
        <div class="absolute -right-24 top-2/3 size-80 rounded-full bg-burgundy-700/30 blur-3xl"></div>
        <div class="absolute left-1/2 top-1/4 size-96 -translate-x-1/2 rounded-full bg-gold-500/10 blur-3xl"></div>
        <div class="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-burgundy-950/70 to-transparent"></div>
      </div>

      <!-- pioggia di bit -->
      <div aria-hidden="true" class="pointer-events-none fixed inset-0 z-0 overflow-hidden font-mono text-gold-200 motion-reduce:hidden">
        @for (b of bits; track $index) {
          <span class="animate-snow absolute -top-6 select-none"
                [style.left]="b.left" [style.font-size]="b.size"
                [style.opacity]="b.opacity" [style.animation-duration]="b.duration"
                [style.animation-delay]="b.delay" [style.--drift]="b.drift">{{ b.char }}</span>
        }
      </div>

      <ng-content />
    </div>
  `,
})
export class XmasBackdropComponent {
  readonly bits = BITS;
}
