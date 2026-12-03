import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export const TEMPLATES = [
  { n: 1, name: 'Circuito' },
  { n: 2, name: 'Nordico' },
  { n: 3, name: 'Arcade' },
  { n: 4, name: 'IPM' },
];

// Selettore fisso per passare da un template della home all'altro (/template/1, /template/2, /template/3)
@Component({
  selector: 'app-template-switcher',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Scegli il template"
         class="fixed bottom-3 left-3 z-50 flex items-center gap-1 rounded-full border border-black/10 bg-white/90 p-1
                font-sans text-xs text-neutral-700 shadow-lg shadow-black/30 backdrop-blur">
      <span class="px-2 font-semibold text-neutral-500">Template</span>
      @for (t of templates; track t.n) {
        <a [routerLink]="'/template/' + t.n" routerLinkActive="!bg-neutral-900 !text-white" [title]="t.name"
           class="grid h-7 min-w-7 place-items-center rounded-full px-2 font-semibold transition hover:bg-neutral-200">
          {{ t.n }}<span class="sr-only"> – {{ t.name }}</span>
        </a>
      }
    </nav>
  `,
})
export class TemplateSwitcherComponent {
  readonly templates = TEMPLATES;
}
