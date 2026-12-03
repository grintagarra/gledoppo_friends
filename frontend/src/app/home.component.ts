import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEPARTMENTS, DEPARTMENT_ICONS } from './departments';
import { GrinchComponent, GrinchRole } from './grinch.component';
import { TreeControlComponent } from './tree-control.component';
import { LightSettingsComponent } from './light-settings.component';
import { TemplateSwitcherComponent } from './template-switcher.component';
import { XmasBackdropComponent } from './xmas-backdrop.component';
import { XmasTreeComponent } from './xmas-tree.component';

// Grinch intorno all'albero: su desktop posizionati ai lati, su mobile in fila sotto
const GRINCHES: { role: GrinchRole; pos: string; delay: string }[] = [
  { role: 'qa', pos: 'lg:left-[6%] lg:top-0', delay: '0s' },
  { role: 'dev', pos: 'lg:left-[21%] lg:bottom-0', delay: '0.8s' },
  { role: 'ops', pos: 'lg:right-[21%] lg:bottom-0', delay: '0.4s' },
  { role: 'sec', pos: 'lg:right-[6%] lg:top-0', delay: '1.2s' },
];

@Component({
  selector: 'app-home',
  imports: [RouterLink, XmasBackdropComponent, XmasTreeComponent, GrinchComponent, TreeControlComponent, LightSettingsComponent, TemplateSwitcherComponent],
  template: `
    <app-xmas-backdrop>
      <main class="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:pt-8">
        <header class="animate-rise text-center motion-reduce:animate-none">
          <p class="font-mono text-[0.7rem] tracking-[0.25em] text-alpine-300 sm:text-xs">
            <span class="text-gold-400">//</span> natale_{{ year }}
          </p>
          <h1 class="bg-linear-to-b from-gold-100 via-gold-300 to-gold-600 bg-clip-text pb-1 font-script text-5xl leading-tight text-transparent
                     drop-shadow-[0_2px_18px_rgba(230,189,87,0.35)] sm:text-6xl lg:text-7xl">
            Buon Natale in Armonia
          </h1>
        </header>

        <!-- l'albero, protagonista della pagina -->
        <section class="relative flex flex-1 flex-col items-center justify-center py-2">
          <app-xmas-tree #tree class="h-[56vh] min-h-[340px] max-h-[780px] w-full max-w-2xl
                                drop-shadow-[0_0_60px_rgba(230,189,87,0.25)] lg:h-[52vh]" />

          <!-- la squadra di Grinch informatici -->
          <div class="mt-1 grid w-full max-w-xs grid-cols-4 gap-1 sm:max-w-sm lg:contents">
            @for (g of grinches; track g.role) {
              <app-grinch [role]="g.role" [delay]="g.delay"
                          class="animate-rise motion-reduce:animate-none lg:absolute lg:w-36 xl:w-40"
                       [class]="g.pos" [style.animation-delay]="0.5 + $index * 0.12 + 's'" />
            }
          </div>
        </section>

        <!-- comandi delle luci reali -->
        <app-tree-control class="animate-rise relative z-20 mx-auto mb-5 block w-full max-w-sm motion-reduce:animate-none
                                 lg:mb-4 lg:max-w-3xl" (openSettings)="openSettings()" />

        <p class="mb-3 text-center font-mono text-xs text-alpine-200 sm:text-sm">
          <span class="text-gold-400">&gt;</span> scegli il tuo reparto<span class="ml-0.5 inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em] bg-gold-300 animate-blink motion-reduce:animate-none"></span>
        </p>

        <nav class="mx-auto grid w-full max-w-5xl grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3" aria-label="Reparti">
          @for (d of departments; track d.slug; let i = $index) {
            <a [routerLink]="'/' + d.slug"
               class="group relative flex items-center gap-2 overflow-hidden rounded-xl border border-gold-400/25
                      bg-linear-to-br from-burgundy-700/80 to-burgundy-950/90 px-2.5 py-2.5 sm:gap-2.5 sm:px-3
                      shadow-md shadow-black/40 backdrop-blur-sm transition duration-300 ease-out
                      animate-rise motion-reduce:animate-none
                      hover:-translate-y-0.5 hover:border-gold-300/80 hover:shadow-gold-500/20
                      focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300
                      active:scale-[0.97] lg:flex-col lg:gap-1.5 lg:py-3 lg:text-center"
               [style.animation-delay]="0.2 + i * 0.07 + 's'">
              <span aria-hidden="true"
                    class="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/15 to-transparent
                           transition-transform duration-700 group-hover:translate-x-[450%]"></span>

              <span class="grid size-7 shrink-0 place-items-center rounded-lg sm:size-8 border border-gold-400/50 bg-burgundy-950/60 text-gold-300
                           transition duration-300 group-hover:border-gold-300 group-hover:text-gold-200
                           group-hover:shadow-[0_0_14px_rgba(230,189,87,0.45)] lg:size-9">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="size-4 lg:size-[18px]">
                  @for (p of icons[d.slug]; track $index) { <path [attr.d]="p" /> }
                </svg>
              </span>

              <span class="min-w-0 leading-tight">
                <span class="block truncate font-serif text-sm font-bold sm:text-base text-gold-100">{{ d.name }}</span>
                <span class="block font-mono text-[10px] text-gold-400/70 group-hover:text-gold-300">/{{ d.slug }}</span>
              </span>
            </a>
          }
        </nav>
      </main>

      <app-light-settings [open]="settingsOpen()" (closed)="settingsOpen.set(false)" />
      <app-template-switcher />
    </app-xmas-backdrop>
  `,
})
export class HomeComponent {
  readonly departments = DEPARTMENTS;
  readonly icons = DEPARTMENT_ICONS;
  readonly grinches = GRINCHES;
  readonly settingsOpen = signal(false);
  private readonly tree = viewChild.required('tree', { read: ElementRef });

  openSettings() {
    this.settingsOpen.set(true);
    // su mobile/tablet il pannello copre la metà bassa: porto l'albero in vista per vedere le palline cambiare
    if (matchMedia('(max-width: 1023px)').matches) {
      (this.tree().nativeElement as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  readonly year = new Date().getFullYear();
}
