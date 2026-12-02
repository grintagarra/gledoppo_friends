import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvatarComponent } from './avatar.component';
import { Department, DEPARTMENT_ICONS } from './departments';
import { LightsService } from './lights.service';
import { XmasBackdropComponent } from './xmas-backdrop.component';
import { XmasTreeComponent } from './xmas-tree.component';

// Pagina del reparto aperta dal QR code: ogni persona accende la sua luce e ne sceglie il colore
@Component({
  selector: 'app-department',
  imports: [RouterLink, AvatarComponent, XmasBackdropComponent, XmasTreeComponent],
  template: `
    <app-xmas-backdrop>
      <main class="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 lg:pt-8">
        <nav class="flex items-center justify-between font-mono text-xs">
          <a routerLink="/" class="rounded-lg border border-gold-400/25 bg-alpine-950/60 px-3 py-1.5 text-alpine-200 transition hover:border-gold-300 hover:text-gold-200">
            <span class="text-gold-400">←</span> cd ~
          </a>
          <span class="flex items-center gap-1.5 rounded-lg border border-gold-400/25 bg-alpine-950/60 px-3 py-1.5 text-alpine-200" title="Collegamento all'albero">
            <span class="size-1.5 rounded-full" [class]="online() ? 'bg-[#7fe0a8] shadow-[0_0_6px_#7fe0a8]' : 'bg-burgundy-400'"></span>
            {{ online() ? 'albero online' : 'albero offline' }}
          </span>
        </nav>

        <header class="animate-rise mt-5 flex flex-col items-center text-center motion-reduce:animate-none">
          <span class="grid size-14 place-items-center rounded-2xl border border-gold-400/50 bg-burgundy-900/70 text-gold-300 shadow-[0_0_24px_rgba(230,189,87,0.25)]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" class="size-7">
              @for (p of icon(); track $index) { <path [attr.d]="p" /> }
            </svg>
          </span>
          <p class="mt-3 font-mono text-[0.7rem] tracking-[0.25em] text-alpine-300 sm:text-xs"><span class="text-gold-400">//</span> reparto</p>
          <h1 class="bg-linear-to-b from-gold-100 via-gold-300 to-gold-600 bg-clip-text font-serif text-4xl font-bold leading-tight text-transparent sm:text-5xl">
            {{ department().name }}
          </h1>
          <p class="mt-1 font-mono text-xs text-alpine-200">
            <span class="text-gold-300">{{ onCount() }}</span>/{{ people().length }} luci accese
          </p>
        </header>

        <div class="mt-6 grid flex-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-10">
          <section class="flex flex-col items-center">
            <app-xmas-tree [dept]="department().slug"
                           class="h-[46vh] min-h-[320px] max-h-[720px] w-full max-w-xl drop-shadow-[0_0_60px_rgba(230,189,87,0.22)] lg:h-[66vh]" />
            <p class="mt-2 text-center font-mono text-[11px] text-alpine-300">le luci del reparto sono in evidenza · tocca una pallina per accenderla</p>
          </section>

          <section aria-labelledby="lista-luci">
            <h2 id="lista-luci" class="mb-3 font-mono text-xs text-alpine-200 sm:text-sm">
              <span class="text-gold-400">&gt;</span> accendi la tua luce
            </h2>

            @if (fxName(); as name) {
              <p class="mb-3 rounded-xl border border-gold-400/25 bg-burgundy-950/60 px-3 py-2 text-xs text-alpine-200">
                Sull'albero è attivo l'effetto <b class="text-gold-200">{{ name }}</b>: i colori si mescolano nell'animazione.
              </p>
            }

            <ul class="flex flex-col gap-2.5">
              @for (p of people(); track p.id; let i = $index) {
                <li class="animate-rise flex items-start gap-3 rounded-2xl border p-3 backdrop-blur-sm transition duration-300 motion-reduce:animate-none"
                    [style.animation-delay]="0.1 + i * 0.05 + 's'"
                    [class]="p.on ? 'border-gold-300/60 bg-burgundy-800/70' : 'border-gold-400/20 bg-alpine-950/60'"
                    [style.box-shadow]="p.on ? '0 0 26px ' + p.color + '40' : 'none'">

                  <app-avatar [avatar]="p.avatar" [color]="p.color" class="size-14 shrink-0 ring-2 transition sm:size-16"
                              [class]="p.on ? 'ring-gold-300' : 'ring-gold-400/25 grayscale-[35%]'" />

                  <div class="min-w-0 flex-1">
                    <p class="truncate font-serif text-lg font-bold leading-tight" [class]="p.on ? 'text-gold-100' : 'text-alpine-100/85'">{{ p.name }}</p>
                    @if (p.desc) {
                      <p class="mt-0.5 text-xs leading-snug text-alpine-100/75">{{ p.desc }}</p>
                    }
                    <p class="mt-1 font-mono text-[10px] text-alpine-300">LED #{{ p.led }}</p>
                  </div>

                  <!-- pallina = selettore colore -->
                  <label class="relative block size-9 shrink-0 cursor-pointer self-center" [title]="'Scegli il colore di ' + p.name">
                    <span class="absolute left-1/2 top-0 h-1.5 w-2.5 -translate-x-1/2 rounded-sm bg-gold-500"></span>
                    <span class="absolute inset-x-0 bottom-0 top-1 rounded-full border transition"
                          [class]="p.on ? 'border-gold-100/70' : 'border-gold-400/40 opacity-70'"
                          [style.background]="'radial-gradient(circle at 35% 30%, #ffffffcc, ' + p.color + ' 40%, #000000aa)'"
                          [style.box-shadow]="p.on ? '0 0 14px ' + p.color : 'none'"></span>
                    <input type="color" [value]="p.color" (change)="svc.update(p.id, { color: $any($event.target).value })"
                           class="absolute inset-0 size-full cursor-pointer opacity-0" [attr.aria-label]="'Colore di ' + p.name" />
                  </label>

                  <button type="button" (click)="svc.toggle(p.id)" [attr.aria-pressed]="p.on"
                          [attr.aria-label]="(p.on ? 'Spegni la luce di ' : 'Accendi la luce di ') + p.name"
                          class="grid size-11 shrink-0 place-items-center self-center rounded-full border transition duration-300 active:scale-90"
                          [class]="p.on
                            ? 'border-gold-200 bg-linear-to-b from-gold-300 to-gold-500 text-burgundy-950 shadow-[0_0_18px_rgba(230,189,87,0.5)]'
                            : 'border-gold-400/40 bg-alpine-900/70 text-gold-300 hover:border-gold-300'">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" class="size-5">
                      <path d="M12 3v8" /><path d="M6.3 6.3a8 8 0 1 0 11.4 0" />
                    </svg>
                  </button>
                </li>
              } @empty {
                <li class="rounded-2xl border border-dashed border-gold-400/30 bg-alpine-950/60 p-6 text-center">
                  <p class="font-serif text-lg text-gold-200">Nessuna luce assegnata</p>
                  <p class="mt-1 text-sm text-alpine-200/80">
                    Assegnale dalla home: <span class="font-mono text-xs text-gold-300">Luci &amp; effetti → Luci</span>, scegliendo il reparto
                    <span class="font-mono text-xs text-gold-300">/{{ department().slug }}</span>.
                  </p>
                </li>
              }
            </ul>
          </section>
        </div>
      </main>
    </app-xmas-backdrop>
  `,
})
export class DepartmentComponent {
  readonly svc = inject(LightsService);
  // arriva dalla "data" della rotta grazie a withComponentInputBinding()
  readonly department = input.required<Department>();

  readonly icon = computed(() => DEPARTMENT_ICONS[this.department().slug] ?? []);
  readonly people = computed(() => this.svc.byLed().filter((p) => p.dept === this.department().slug));
  readonly onCount = computed(() => this.people().filter((p) => p.on).length);
  readonly online = computed(() => this.svc.wsConnected() && !!this.svc.device()?.device);
  readonly fxName = computed(() => {
    const fx = this.svc.effect().fx;
    return fx > 0 ? (this.svc.effects().find((e) => e.id === fx)?.name ?? `#${fx}`) : null;
  });
}
