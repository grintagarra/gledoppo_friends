import { Component, computed, inject, output } from '@angular/core';
import { LightsService } from './lights.service';

// Pannello che comanda le luci reali dell'albero (Gledopto/WLED) tramite il backend
@Component({
  selector: 'app-tree-control',
  template: `
    <section class="rounded-2xl border border-gold-400/30 bg-alpine-950/75 p-3 shadow-xl shadow-black/40 backdrop-blur-md
                    lg:flex lg:items-center lg:gap-6 lg:px-5"
             aria-label="Controllo luci dell'albero">
      <header class="flex items-center justify-between gap-2 font-mono text-[11px] lg:shrink-0 lg:flex-col lg:items-start lg:gap-1">
        <span class="text-gold-300"><span class="text-alpine-400">$</span> albero.ctl</span>
        <span class="flex items-center gap-2.5 text-alpine-200/80">
          @for (s of status(); track s.label) {
            <span class="flex items-center gap-1" [title]="s.title">
              <span class="size-1.5 rounded-full"
                    [class]="s.ok ? 'bg-[#7fe0a8] shadow-[0_0_6px_#7fe0a8]' : 'bg-burgundy-400'"></span>
              {{ s.label }}
            </span>
          }
        </span>
      </header>

      <div class="mt-3 flex items-center gap-2 lg:mt-0 lg:shrink-0 lg:gap-3">
        <button type="button" (click)="togglePower()" [disabled]="!svc.wsConnected()"
                class="flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold
                       transition duration-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                [class]="anyOn()
                  ? 'border-gold-400/60 bg-burgundy-800 text-gold-200 hover:bg-burgundy-700 hover:border-gold-300'
                  : 'border-gold-300 bg-linear-to-b from-gold-300 to-gold-500 text-burgundy-950 shadow-[0_0_18px_rgba(230,189,87,0.45)] hover:from-gold-200 hover:to-gold-400'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" class="size-4">
            <path d="M12 3v8" /><path d="M6.3 6.3a8 8 0 1 0 11.4 0" />
          </svg>
          {{ anyOn() ? 'Spegni tutte' : 'Accendi tutte' }}
        </button>

        <button type="button" (click)="openSettings.emit()" title="Luci, colori ed effetti"
                class="flex shrink-0 items-center gap-1.5 rounded-xl border border-gold-400/40 bg-alpine-900/80 px-3 py-2
                       font-mono text-xs text-gold-200 transition hover:border-gold-300 hover:bg-alpine-800 active:scale-95">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="size-4 text-gold-400">
            <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" />
          </svg>
          <span class="sm:hidden">Effetti</span><span class="hidden sm:inline">Luci &amp; effetti</span>
        </button>

        <div class="min-w-0 flex-1 text-right font-mono leading-tight lg:ml-2">
          <span class="text-lg font-bold text-gold-200">{{ svc.onCount() }}</span>
          <span class="text-xs text-alpine-300">/{{ svc.people().length }}</span>
          <span class="block text-[10px] uppercase tracking-widest text-alpine-300/80">accese</span>
        </div>
      </div>

      <label class="mt-3 flex items-center gap-2.5 font-mono text-[11px] text-alpine-200 lg:mt-0 lg:flex-1">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="size-4 shrink-0 text-gold-400">
          <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        <span class="sr-only">Luminosità</span>
        <input type="range" min="1" max="255" [value]="svc.brightness()" [disabled]="!svc.wsConnected()"
               (change)="svc.setBrightness(+$any($event.target).value)"
               class="h-1.5 min-w-0 flex-1 cursor-pointer accent-gold-400 disabled:cursor-not-allowed" />
        <span class="w-9 text-right text-gold-300">{{ percent() }}%</span>
      </label>
    </section>
  `,
})
export class TreeControlComponent {
  readonly svc = inject(LightsService);
  readonly openSettings = output();

  readonly anyOn = computed(() => this.svc.onCount() > 0);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly status = computed(() => {
    const d = this.svc.device();
    const srv = { label: 'srv', ok: this.svc.wsConnected(), title: 'Backend' };
    // via HTTP basta sapere se la centralina risponde; via MQTT servono broker e centralina
    if (d?.mode === 'http') return [srv, { label: 'wled', ok: d.device, title: `Centralina ${d.target}` }];
    return [srv, { label: 'mqtt', ok: !!d?.link, title: 'Broker MQTT' }, { label: 'albero', ok: !!d?.device, title: 'Centralina' }];
  });

  togglePower() {
    this.svc.setAll(!this.anyOn());
  }
}
