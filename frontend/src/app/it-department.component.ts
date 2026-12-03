import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvatarComponent } from './avatar.component';
import { ItTeamBase } from './it-team';
import { XmasBackdropComponent } from './xmas-backdrop.component';

// Pagina del reparto IT (aperta dal QR code /it): solo le persone dell'IT, presentate come badge aziendali.
// Tono: professionale con ironia da ufficio informatico. Ogni badge comanda la luce della persona.
@Component({
  selector: 'app-it-department',
  imports: [RouterLink, AvatarComponent, XmasBackdropComponent],
  template: `
    <app-xmas-backdrop>
      <main class="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-12 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 lg:pt-8">
        <nav class="flex items-center justify-between font-mono text-xs">
          <a routerLink="/" class="rounded-lg border border-gold-400/25 bg-alpine-950/60 px-3 py-1.5 text-alpine-200 transition hover:border-gold-300 hover:text-gold-200">
            <span class="text-gold-400">←</span> cd ~
          </a>
          <span class="flex items-center gap-1.5 rounded-lg border border-gold-400/25 bg-alpine-950/60 px-3 py-1.5 text-alpine-200">
            <span class="size-1.5 rounded-full" [class]="online() ? 'bg-[#7fe0a8] shadow-[0_0_6px_#7fe0a8]' : 'bg-burgundy-400'"></span>
            {{ online() ? 'albero online' : 'albero offline' }}
          </span>
        </nav>

        <!-- intestazione -->
        <header class="animate-rise mt-6 text-center motion-reduce:animate-none">
          <p class="font-mono text-[0.7rem] tracking-[0.25em] text-alpine-300 sm:text-xs"><span class="text-gold-400">//</span> reparto informatico · divisione polo nord</p>
          <h1 class="mt-1 bg-linear-to-b from-gold-100 via-gold-300 to-gold-600 bg-clip-text font-serif text-5xl font-bold leading-tight text-transparent sm:text-6xl">
            IT Team
          </h1>
          <p class="mx-auto mt-2 max-w-xl text-sm text-alpine-100/85 sm:text-base">
            Quelli che tengono accese le luci (anche quelle vere).
            Abbiamo provato a spegnere e riaccendere: adesso brilla.
          </p>
        </header>

        <!-- cruscotto semi-serio -->
        <section class="animate-rise mt-6 grid grid-cols-2 gap-2 motion-reduce:animate-none sm:grid-cols-4" style="animation-delay:.1s" aria-label="Indicatori del reparto">
          @for (k of kpis(); track k.label) {
            <div class="rounded-xl border border-gold-400/25 bg-alpine-950/70 px-3 py-2.5 backdrop-blur-sm">
              <p class="font-mono text-[10px] uppercase tracking-widest text-alpine-300">{{ k.label }}</p>
              <p class="mt-0.5 font-serif text-2xl font-bold text-gold-200">{{ k.value }}</p>
              <p class="font-mono text-[10px] text-alpine-200/70">{{ k.note }}</p>
            </div>
          }
        </section>

        <!-- il pulsante più famoso dell'IT -->
        <section class="mt-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
          <button type="button" (click)="reboot()" [disabled]="rebooting() || !people().length || !svc.wsConnected()"
                  class="flex items-center gap-2 rounded-xl border border-gold-300 bg-linear-to-b from-gold-300 to-gold-500 px-4 py-2.5
                         font-mono text-sm font-bold text-burgundy-950 shadow-[0_0_18px_rgba(230,189,87,0.4)] transition
                         hover:from-gold-200 hover:to-gold-400 active:scale-95 disabled:opacity-50">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" class="size-4" [class.animate-spin]="rebooting()">
              <path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" />
            </svg>
            {{ rebooting() ? 'Riavvio in corso…' : 'Spegni e riaccendi il reparto' }}
          </button>
          <p class="h-5 font-mono text-xs text-alpine-200" aria-live="polite">{{ rebootLog() }}</p>
        </section>

        <!-- badge delle persone -->
        <section class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Persone del reparto IT">
          @for (p of badges(); track p.id; let i = $index) {
            <article class="badge animate-rise relative flex flex-col overflow-hidden rounded-2xl border bg-linear-to-b from-alpine-900/95 to-alpine-950/95
                            shadow-xl shadow-black/40 backdrop-blur-sm motion-reduce:animate-none"
                     [style.animation-delay]="0.15 + i * 0.06 + 's'"
                     [class]="p.on ? 'border-gold-300/70' : 'border-gold-400/20'"
                     [style.box-shadow]="p.on ? '0 0 30px ' + p.color + '45' : null">
              <!-- fascetta del badge -->
              <div class="flex items-center justify-between bg-burgundy-800/90 px-4 py-2 font-mono text-[10px] tracking-widest text-gold-200">
                <span>IPM · IT DEPT</span>
                <span class="h-2 w-10 rounded-full bg-burgundy-950/80" aria-hidden="true"></span>
                <span>ID IT-{{ pad(i + 1) }}</span>
              </div>

              <div class="flex gap-3 p-4">
                <app-avatar [avatar]="p.avatar" [color]="p.color" class="size-20 shrink-0 rounded-xl ring-2 transition"
                            [class]="p.on ? 'ring-gold-300' : 'ring-gold-400/25 grayscale-[40%]'" />
                <div class="min-w-0 flex-1">
                  <h2 class="truncate font-serif text-xl font-bold leading-tight" [class]="p.on ? 'text-gold-100' : 'text-alpine-100/90'">{{ p.name }}</h2>
                  <p class="mt-0.5 font-mono text-[10px] text-gold-400/90">accesso: {{ p.clearance }}</p>
                  <p class="mt-1.5 flex items-center gap-1.5 text-[11px]" [class]="p.on ? 'text-[#7fe0a8]' : 'text-alpine-300'">
                    <span class="size-2 rounded-full" [class]="p.on ? 'bg-[#7fe0a8] shadow-[0_0_6px_#7fe0a8]' : 'bg-alpine-400/60'"></span>
                    {{ p.on ? 'Online · disponibile' : 'Offline · ' + p.offline }}
                  </p>
                </div>
              </div>

              @if (p.desc) {
                <p class="px-4 text-sm leading-snug text-alpine-100/85">{{ p.desc }}</p>
              }

              <!-- statistiche assolutamente scientifiche -->
              <dl class="mx-4 mb-4 mt-3 grid grid-cols-3 gap-1.5 text-center font-mono">
                @for (s of p.stats; track s.label) {
                  <div class="rounded-lg border border-gold-400/15 bg-alpine-950/70 px-1 py-1.5">
                    <dd class="text-base font-bold text-gold-200">{{ s.value }}</dd>
                    <dt class="text-[9px] leading-tight text-alpine-300">{{ s.label }}</dt>
                  </div>
                }
              </dl>

              <!-- comandi della luce -->
              <div class="mt-auto flex items-center gap-3 border-t border-gold-400/15 px-4 py-3">
                <span class="font-mono text-[10px] text-alpine-300">LED #{{ p.led }}</span>
                <label class="relative ml-auto block size-9 shrink-0 cursor-pointer" [title]="'Scegli il colore di ' + p.name">
                  <span class="absolute inset-0 rounded-full border transition"
                        [class]="p.on ? 'border-gold-100/70' : 'border-gold-400/40 opacity-70'"
                        [style.background]="'radial-gradient(circle at 35% 30%, #ffffffcc, ' + p.color + ' 40%, #000000aa)'"
                        [style.box-shadow]="p.on ? '0 0 14px ' + p.color : 'none'"></span>
                  <input type="color" [value]="p.color" (change)="svc.update(p.id, { color: $any($event.target).value })"
                         class="absolute inset-0 size-full cursor-pointer opacity-0" [attr.aria-label]="'Colore di ' + p.name" />
                </label>
                <button type="button" (click)="svc.toggle(p.id)" [attr.aria-pressed]="p.on"
                        [attr.aria-label]="(p.on ? 'Spegni la luce di ' : 'Accendi la luce di ') + p.name"
                        class="flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-mono text-xs font-semibold transition active:scale-95"
                        [class]="p.on
                          ? 'border-gold-200 bg-linear-to-b from-gold-300 to-gold-500 text-burgundy-950 shadow-[0_0_14px_rgba(230,189,87,0.45)]'
                          : 'border-gold-400/40 bg-alpine-900/70 text-gold-300 hover:border-gold-300'">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" class="size-4">
                    <path d="M12 3v8" /><path d="M6.3 6.3a8 8 0 1 0 11.4 0" />
                  </svg>
                  {{ p.on ? 'Log out' : 'Log in' }}
                </button>
              </div>
            </article>
          } @empty {
            <div class="rounded-2xl border border-dashed border-gold-400/30 bg-alpine-950/60 p-8 text-center sm:col-span-2 lg:col-span-3">
              <p class="font-mono text-sm text-gold-300">404 · team not found</p>
              <p class="mt-2 font-serif text-xl text-gold-100">Il reparto IT è in smart working sul Polo Nord</p>
              <p class="mx-auto mt-2 max-w-md text-sm text-alpine-200/80">
                Nessuna luce è ancora assegnata all'IT. Assegnale dalla home
                (<span class="font-mono text-xs text-gold-300">Luci &amp; effetti → Luci</span>, reparto <span class="font-mono text-xs text-gold-300">/it</span>)
                oppure importa l'elenco con <span class="font-mono text-xs text-gold-300">scripts/import-persone.js</span>.
              </p>
            </div>
          }
        </section>

        <!-- FAQ dell'helpdesk -->
        <section class="mx-auto mt-10 w-full max-w-3xl" aria-labelledby="faq-it">
          <h2 id="faq-it" class="text-center font-mono text-xs text-alpine-200 sm:text-sm"><span class="text-gold-400">&gt;</span> helpdesk --faq</h2>
          <div class="mt-3 flex flex-col gap-2">
            @for (f of faq; track f.q) {
              <details class="group rounded-xl border border-gold-400/20 bg-alpine-950/70 px-4 py-3 backdrop-blur-sm open:border-gold-300/50">
                <summary class="flex cursor-pointer list-none items-center justify-between gap-3 font-serif text-lg text-gold-100">
                  {{ f.q }}
                  <span class="font-mono text-sm text-gold-400 transition group-open:rotate-45">+</span>
                </summary>
                <p class="mt-1.5 text-sm text-alpine-100/85">{{ f.a }}</p>
              </details>
            }
          </div>
          <p class="mt-6 text-center font-mono text-[11px] text-alpine-300">
            SLA garantito: risposta entro 24 ore lavorative (di Babbo Natale). Nessun elfo è stato riavviato durante la realizzazione di questa pagina.
          </p>
        </section>
      </main>
    </app-xmas-backdrop>
  `,
  styles: `
    :host { display: block; }
    /* il badge dondola appeso al cordino quando ci passi sopra */
    .badge { transform-origin: 50% -20px; transition: transform .3s ease-out; }
    .badge:hover { animation: swing 1.4s ease-in-out; }
    @keyframes swing { 20% { transform: rotate(2deg); } 45% { transform: rotate(-1.5deg); } 70% { transform: rotate(.8deg); } 100% { transform: rotate(0); } }
    @media (prefers-reduced-motion: reduce) { .badge:hover { animation: none; } }
  `,
})
export class ItDepartmentComponent extends ItTeamBase {}
