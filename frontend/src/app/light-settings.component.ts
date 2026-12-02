import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AvatarComponent } from './avatar.component';
import { DEPARTMENTS } from './departments';
import { LightsService } from './lights.service';

type Tab = 'effetti' | 'colori' | 'luci';

// Colori rapidi da applicare a tutte le luci
const SWATCHES = [
  { name: 'Oro', color: '#e6bd57' },
  { name: 'Borgogna', color: '#8c1c2f' },
  { name: 'Verde alpino', color: '#2a7a56' },
  { name: 'Bianco caldo', color: '#fff3c4' },
  { name: 'Rosso', color: '#ff2a3a' },
  { name: 'Ghiaccio', color: '#7cc8ff' },
  { name: 'Viola', color: '#a46bff' },
  { name: 'Arancio', color: '#ff8a1f' },
];

// Pannello laterale: effetti WLED, colori e gestione delle singole luci
@Component({
  selector: 'app-light-settings',
  imports: [AvatarComponent],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <!-- niente sfondo scuro: l'albero resta visibile (e cliccabile) mentre si cambiano luci ed effetti.
         Mobile/tablet: pannello dal basso a metà schermo · desktop: colonna a destra -->
    <div class="pointer-events-none fixed inset-0 z-50">
      <aside role="dialog" aria-modal="false" aria-label="Luci ed effetti" [attr.inert]="open() ? null : ''"
             class="pointer-events-auto absolute inset-x-0 bottom-0 flex h-[46dvh] flex-col rounded-t-3xl border-t border-gold-400/40
                    bg-alpine-950/95 text-gold-100 shadow-[0_-12px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl transition-transform duration-300 ease-out
                    lg:inset-x-auto lg:inset-y-0 lg:right-0 lg:h-auto lg:w-full lg:max-w-md lg:rounded-none lg:border-t-0 lg:border-l lg:shadow-2xl"
             [class]="open() ? 'translate-y-0 lg:translate-x-0' : 'translate-y-full lg:translate-y-0 lg:translate-x-full'">

        <span aria-hidden="true" class="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-gold-400/40 lg:hidden"></span>
        <header class="flex items-start justify-between gap-3 border-b border-gold-400/20 px-5 pb-3 pt-2 lg:pb-4 lg:pt-[max(1.25rem,env(safe-area-inset-top))]">
          <div>
            <p class="font-mono text-[11px] text-alpine-300"><span class="text-gold-400">$</span> albero.config</p>
            <h2 class="font-serif text-xl font-bold text-gold-100 lg:text-2xl">Luci &amp; effetti</h2>
          </div>
          <button type="button" (click)="closed.emit()" aria-label="Chiudi"
                  class="grid size-9 place-items-center rounded-lg border border-gold-400/30 text-gold-300 transition hover:border-gold-300 hover:text-gold-100">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="size-4"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        <nav class="grid grid-cols-3 gap-1 border-b border-gold-400/20 p-2 font-mono text-xs" role="tablist">
          @for (t of tabs; track t.id) {
            <button type="button" role="tab" [attr.aria-selected]="tab() === t.id" (click)="tab.set(t.id)"
                    class="rounded-lg px-2 py-2 transition"
                    [class]="tab() === t.id ? 'bg-burgundy-800 text-gold-100 shadow-inner' : 'text-alpine-200 hover:bg-alpine-900 hover:text-gold-200'">
              {{ t.label }}@if (t.id === 'luci') { ({{ svc.people().length }}) }
            </button>
          }
        </nav>

        <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4 [scrollbar-color:var(--color-alpine-700)_transparent]">
          @switch (tab()) {
            @case ('effetti') {
              <div class="rounded-xl border border-gold-400/25 bg-alpine-900/60 p-3">
                <p class="font-mono text-[11px] uppercase tracking-widest text-alpine-300">effetto attivo</p>
                <div class="mt-1 flex items-center justify-between gap-2">
                  <span class="font-serif text-xl font-bold text-gold-200">{{ activeName() }}</span>
                  @if (fx() > 0) {
                    <button type="button" (click)="pick(0)"
                            class="shrink-0 rounded-lg border border-gold-400/40 px-2.5 py-1 font-mono text-[11px] text-gold-300 transition hover:border-gold-300">
                      colori fissi
                    </button>
                  }
                </div>
                @if (fx() > 0) {
                  <label class="mt-3 flex items-center gap-3 font-mono text-[11px] text-alpine-200">
                    <span class="w-20">velocità</span>
                    <input type="range" min="0" max="255" [value]="svc.effect().sx" (change)="svc.setEffect({ sx: +$any($event.target).value })"
                           class="h-1.5 flex-1 cursor-pointer accent-gold-400" />
                  </label>
                  <label class="mt-2 flex items-center gap-3 font-mono text-[11px] text-alpine-200">
                    <span class="w-20">intensità</span>
                    <input type="range" min="0" max="255" [value]="svc.effect().ix" (change)="svc.setEffect({ ix: +$any($event.target).value })"
                           class="h-1.5 flex-1 cursor-pointer accent-gold-400" />
                  </label>
                  <label class="mt-2 flex items-center gap-3 font-mono text-[11px] text-alpine-200">
                    <span class="w-20">palette</span>
                    <select (change)="svc.setEffect({ pal: +$any($event.target).value })"
                            class="min-w-0 flex-1 rounded-md border border-gold-400/30 bg-alpine-950 px-2 py-1 text-gold-100">
                      @for (p of svc.palettes(); track p.id) {
                        <option [value]="p.id" [selected]="p.id === svc.effect().pal">{{ p.name }}</option>
                      }
                    </select>
                  </label>
                } @else {
                  <p class="mt-1 text-sm text-alpine-200/80">Ogni luce mostra il colore della sua persona.</p>
                }
              </div>

              <input type="search" placeholder="Cerca effetto…" [value]="query()" (input)="query.set($any($event.target).value)"
                     class="mt-4 w-full rounded-lg border border-gold-400/25 bg-alpine-900/60 px-3 py-2 font-mono text-sm text-gold-100
                            placeholder:text-alpine-300/60 focus:border-gold-300 focus:outline-none" />

              <div class="mt-3 grid grid-cols-2 gap-1.5">
                @for (e of filteredEffects(); track e.id) {
                  <button type="button" (click)="pick(e.id)"
                          class="truncate rounded-lg border px-2.5 py-2 text-left text-sm transition active:scale-95"
                          [class]="e.id === fx()
                            ? 'border-gold-300 bg-burgundy-800 text-gold-100 shadow-[0_0_12px_rgba(230,189,87,0.3)]'
                            : 'border-gold-400/15 bg-alpine-900/50 text-alpine-100 hover:border-gold-400/50 hover:text-gold-100'">
                    <span class="mr-1 font-mono text-[10px] text-gold-400/70">{{ e.id }}</span>{{ e.id === 0 ? 'Colori fissi' : e.name }}
                  </button>
                } @empty {
                  <p class="col-span-2 py-6 text-center font-mono text-xs text-alpine-300">nessun effetto trovato</p>
                }
              </div>
            }

            @case ('colori') {
              <p class="font-mono text-[11px] uppercase tracking-widest text-alpine-300">un colore per tutte</p>
              <div class="mt-3 grid grid-cols-4 gap-3">
                @for (s of swatches; track s.color) {
                  <button type="button" (click)="svc.setAll(true, s.color)" [title]="s.name"
                          class="group flex flex-col items-center gap-1.5">
                    <span class="size-12 rounded-full border-2 border-gold-400/40 shadow-inner transition group-hover:scale-110 group-hover:border-gold-200 group-active:scale-95"
                          [style.background]="'radial-gradient(circle at 35% 30%, #ffffffaa, ' + s.color + ' 45%, #00000066)'"
                          [style.box-shadow]="'0 0 16px ' + s.color + '66'"></span>
                    <span class="text-[11px] text-alpine-200">{{ s.name }}</span>
                  </button>
                }
              </div>

              <div class="mt-6 flex items-center gap-3 rounded-xl border border-gold-400/25 bg-alpine-900/60 p-3">
                <input type="color" [value]="custom()" (input)="custom.set($any($event.target).value)" aria-label="Colore personalizzato"
                       class="size-11 shrink-0 cursor-pointer rounded-full border-2 border-gold-400/40 bg-transparent p-0
                              [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0
                              [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0" />
                <span class="flex-1 font-mono text-sm text-gold-200">{{ custom() }}</span>
                <button type="button" (click)="svc.setAll(true, custom())"
                        class="rounded-lg bg-linear-to-b from-gold-300 to-gold-500 px-3 py-2 font-mono text-xs font-semibold text-burgundy-950 transition hover:from-gold-200 active:scale-95">
                  applica a tutte
                </button>
              </div>

              <p class="mt-6 font-mono text-[11px] uppercase tracking-widest text-alpine-300">luminosità</p>
              <label class="mt-2 flex items-center gap-3 font-mono text-xs text-alpine-200">
                <input type="range" min="1" max="255" [value]="svc.brightness()" (change)="svc.setBrightness(+$any($event.target).value)"
                       class="h-1.5 flex-1 cursor-pointer accent-gold-400" />
                <span class="w-10 text-right text-gold-300">{{ percent() }}%</span>
              </label>
              @if (fx() > 0) {
                <p class="mt-6 rounded-lg border border-gold-400/20 bg-burgundy-950/50 p-3 text-xs text-alpine-200">
                  È attivo l'effetto <b class="text-gold-200">{{ activeName() }}</b>: usa i primi colori delle luci accese.
                </p>
              }
            }

            @case ('luci') {
              <input type="search" placeholder="Cerca persona…" [value]="peopleQuery()" (input)="peopleQuery.set($any($event.target).value)"
                     class="w-full rounded-lg border border-gold-400/25 bg-alpine-900/60 px-3 py-2 font-mono text-sm text-gold-100
                            placeholder:text-alpine-300/60 focus:border-gold-300 focus:outline-none" />
              <div class="mt-3 flex flex-wrap gap-1.5 font-mono text-[11px]">
                @for (d of deptFilters(); track d.slug) {
                  <button type="button" (click)="deptFilter.set(d.slug)"
                          class="rounded-full border px-2.5 py-1 transition"
                          [class]="deptFilter() === d.slug ? 'border-gold-300 bg-burgundy-800 text-gold-100' : 'border-gold-400/20 text-alpine-200 hover:border-gold-400/50'">
                    {{ d.name }} <span class="text-gold-400/70">{{ d.count }}</span>
                  </button>
                }
              </div>
              <ul class="mt-2 divide-y divide-gold-400/10">
                @for (p of filteredPeople(); track p.id) {
                  <li class="flex items-center gap-2.5 py-2">
                    <span class="w-6 shrink-0 font-mono text-[11px] text-alpine-300">#{{ p.led }}</span>
                    <app-avatar [avatar]="p.avatar" [color]="p.color" class="size-9 shrink-0 ring-1 ring-gold-400/30" [title]="p.desc" />
                    <input type="color" [value]="p.color" (change)="svc.update(p.id, { color: $any($event.target).value })"
                           [attr.aria-label]="'Colore di ' + p.name"
                           class="size-8 shrink-0 cursor-pointer rounded-full border-2 bg-transparent p-0 transition
                                  [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0
                                  [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0"
                           [class]="p.on ? 'border-gold-300' : 'border-alpine-700 opacity-60'"
                           [style.box-shadow]="p.on ? '0 0 12px ' + p.color : 'none'" />
                    <div class="min-w-0 flex-1">
                      <input [value]="p.name" (change)="svc.update(p.id, { name: $any($event.target).value })" maxlength="40"
                             [attr.aria-label]="'Nome luce ' + p.led"
                             class="w-full rounded-md border border-transparent bg-transparent px-2 py-0.5 text-sm transition
                                    focus:border-gold-400/40 focus:bg-alpine-900 focus:outline-none"
                             [class]="p.on ? 'text-gold-100' : 'text-alpine-200/70'" />
                      <select (change)="svc.update(p.id, { dept: $any($event.target).value })" [attr.aria-label]="'Reparto di ' + p.name"
                              class="ml-1 max-w-full cursor-pointer rounded border-0 bg-transparent py-0 pl-1 font-mono text-[11px] text-gold-400/80 hover:text-gold-300 focus:outline-none">
                        @for (d of departments; track d.slug) {
                          <option [value]="d.slug" [selected]="d.slug === p.dept" class="bg-alpine-950 text-gold-100">/{{ d.slug }}</option>
                        }
                      </select>
                    </div>
                    <button type="button" role="switch" [attr.aria-checked]="p.on" (click)="svc.toggle(p.id)"
                            [attr.aria-label]="(p.on ? 'Spegni ' : 'Accendi ') + p.name"
                            class="relative h-6 w-11 shrink-0 rounded-full border transition"
                            [class]="p.on ? 'border-gold-300 bg-gold-500' : 'border-alpine-700 bg-alpine-900'">
                      <span class="absolute top-0.5 left-0.5 size-[18px] rounded-full shadow transition-transform"
                            [class]="p.on ? 'translate-x-5 bg-burgundy-900' : 'bg-alpine-300'"></span>
                    </button>
                  </li>
                } @empty {
                  <li class="py-6 text-center font-mono text-xs text-alpine-300">nessuna persona trovata</li>
                }
              </ul>
            }
          }
        </div>
      </aside>
    </div>
  `,
})
export class LightSettingsComponent {
  readonly svc = inject(LightsService);
  readonly open = input(false);
  readonly closed = output();

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'effetti', label: 'Effetti' },
    { id: 'colori', label: 'Colori' },
    { id: 'luci', label: 'Luci' },
  ];
  readonly swatches = SWATCHES;
  readonly tab = signal<Tab>('effetti');
  readonly query = signal('');
  readonly peopleQuery = signal('');
  readonly custom = signal('#e6bd57');
  readonly departments = DEPARTMENTS;
  readonly deptFilter = signal('tutti');
  readonly deptFilters = computed(() => {
    const people = this.svc.people();
    return [
      { slug: 'tutti', name: 'tutti', count: people.length },
      ...DEPARTMENTS.map((d) => ({ slug: d.slug, name: d.slug, count: people.filter((p) => p.dept === d.slug).length })),
    ];
  });

  readonly fx = computed(() => this.svc.effect().fx);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly activeName = computed(() =>
    this.fx() === 0 ? 'Colori fissi' : (this.svc.effects().find((e) => e.id === this.fx())?.name ?? `#${this.fx()}`),
  );
  readonly filteredEffects = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.svc.effects().filter((e) => !q || e.name.toLowerCase().includes(q) || String(e.id) === q);
  });
  readonly filteredPeople = computed(() => {
    const q = this.peopleQuery().trim().toLowerCase();
    const dept = this.deptFilter();
    return this.svc
      .byLed()
      .filter((p) => dept === 'tutti' || p.dept === dept)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.led) === q);
  });

  pick(fx: number) {
    this.svc.setEffect({ fx });
    // un effetto si vede solo con l'albero acceso
    if (fx > 0 && this.svc.onCount() === 0) this.svc.setAll(true);
  }
}
