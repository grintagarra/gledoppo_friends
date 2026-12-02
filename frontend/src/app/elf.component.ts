import { Component, computed, input } from '@angular/core';

export type ElfRole = 'qa' | 'dev' | 'ops' | 'sec';

const INFO: Record<ElfRole, { title: string; short: string; long: string }> = {
  qa: { title: 'Controllo Qualità', short: 'test ✓', long: '✓ 0 bug trovati' },
  dev: { title: 'Sviluppo', short: 'git push', long: '$ git push origin natale' },
  ops: { title: 'Sistemi', short: 'up 100%', long: 'uptime: 100%' },
  sec: { title: 'Sicurezza', short: 'fw: ON', long: 'firewall: ON' },
};

const SKIN = '#f2c9a0';
const TUNIC = '#1d6345';

// Elfo informatico: corpo comune + attrezzo diverso per ogni ruolo
@Component({
  selector: 'app-elf',
  template: `
    <figure class="flex flex-col items-center">
      <figcaption class="relative mb-1 whitespace-nowrap rounded-md border border-gold-400/40 bg-alpine-950/85 px-1.5 py-0.5
                         font-mono text-[9px] text-alpine-200 shadow-md lg:px-2 lg:text-[11px]">
        <span class="lg:hidden">{{ info().short }}</span>
        <span class="hidden lg:inline">{{ info().long }}</span>
        <span class="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 border-b border-r border-gold-400/40 bg-alpine-950"></span>
      </figcaption>

      <svg viewBox="0 0 120 160" class="bob w-full motion-reduce:animate-none" [style.animation-delay]="delay()" aria-hidden="true">
        <ellipse cx="60" cy="152" rx="28" ry="4" fill="#000" opacity=".3" />

        <!-- gambe a righe e scarpe a punta -->
        <rect x="50" y="118" width="8" height="28" fill="#fbf3d9" />
        <rect x="62" y="118" width="8" height="28" fill="#fbf3d9" />
        @for (y of [122, 130, 138]; track y) {
          <rect x="50" [attr.y]="y" width="8" height="3" fill="#8c1c2f" />
          <rect x="62" [attr.y]="y" width="8" height="3" fill="#8c1c2f" />
        }
        <path d="M58 147H44q-8 0-8-7q4 4 9 2q7-2 13 1z" fill="#5c0f1e" />
        <path d="M62 147h14q8 0 8-7q-4 4-9 2q-7-2-13 1z" fill="#5c0f1e" />
        <circle cx="36" cy="140" r="2.5" fill="#f0d283" />
        <circle cx="84" cy="140" r="2.5" fill="#f0d283" />

        <!-- tunica, cintura, colletto -->
        <path d="M42 122L47 88q13-6 26 0l5 34z" [attr.fill]="tunic" />
        <path d="M42 121l4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7v-7z" fill="#154f37" stroke="#e6bd57" stroke-width=".8" />
        <rect x="45" y="106" width="30" height="5" fill="#8c6621" />
        <rect x="56" y="104.5" width="8" height="8" rx="1" fill="none" stroke="#f0d283" stroke-width="1.5" />
        <polygon points="46,88 50,95 54,89 58,96 62,89 66,96 70,89 74,88 60,84" fill="#8c1c2f" />

        <!-- testa -->
        <polygon points="45,64 30,53 46,72" [attr.fill]="skin" stroke="#d9a77a" stroke-width=".8" />
        <polygon points="75,64 90,53 74,72" [attr.fill]="skin" stroke="#d9a77a" stroke-width=".8" />
        <circle cx="60" cy="66" r="16" [attr.fill]="skin" />
        <circle cx="51" cy="71" r="3" fill="#ff8a9a" opacity=".45" />
        <circle cx="69" cy="71" r="3" fill="#ff8a9a" opacity=".45" />
        <circle cx="54" cy="64" r="1.8" fill="#2a050d" />
        <circle cx="66" cy="64" r="1.8" fill="#2a050d" />
        <circle cx="60" cy="68.5" r="1.6" fill="#e8a98a" />
        <path d="M55 72q5 4 10 0" fill="none" stroke="#2a050d" stroke-width="1.4" stroke-linecap="round" />

        <!-- cappello -->
        <path d="M43 58q-1-24 23-36q22-10 34 2q-16-2-22 14l-1 20z" fill="#741526" />
        <path d="M50 40q6-12 18-16" fill="none" stroke="#a8283d" stroke-width="3" stroke-linecap="round" />
        <rect x="41" y="53" width="38" height="8" rx="4" fill="#fbf3d9" />
        <circle cx="100" cy="24" r="6" fill="#f0d283" />

        @switch (role()) {
          @case ('qa') {
            <!-- checklist -->
            <path d="M48 92q-10 6-12 12" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
            <rect x="18" y="96" width="22" height="28" rx="2" fill="#fbf3d9" stroke="#8c6621" />
            <rect x="24" y="93" width="10" height="5" rx="1" fill="#d4a437" />
            @for (y of [105, 112, 119]; track y) {
              <path [attr.d]="'M21 ' + y + 'l2 2 4-4'" fill="none" stroke="#2a7a56" stroke-width="1.6" stroke-linecap="round" />
              <line x1="30" [attr.y1]="y" x2="37" [attr.y2]="y" stroke="#74b593" stroke-width="1.6" />
            }
            <circle cx="38" cy="104" r="4" [attr.fill]="skin" />
            <!-- lente che ispeziona -->
            <g class="sway">
              <path d="M72 92q12-6 16-16" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
              <line x1="88" y1="76" x2="94" y2="67" stroke="#8c6621" stroke-width="4" stroke-linecap="round" />
              <circle cx="100" cy="59" r="10" fill="#7fe0a8" fill-opacity=".25" stroke="#e6bd57" stroke-width="3" />
              <path d="M94 55a7 7 0 0 1 6-4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".8" />
              <circle cx="88" cy="76" r="4" [attr.fill]="skin" />
            </g>
          }
          @case ('dev') {
            <!-- occhiali -->
            <circle cx="54" cy="64" r="4.5" fill="none" stroke="#e6bd57" stroke-width="1.3" />
            <circle cx="66" cy="64" r="4.5" fill="none" stroke="#e6bd57" stroke-width="1.3" />
            <line x1="58.5" y1="64" x2="61.5" y2="64" stroke="#e6bd57" stroke-width="1.3" />
            <!-- portatile -->
            <path d="M48 92q-6 10-2 18" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
            <path d="M72 92q6 10 2 18" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
            <rect x="36" y="88" width="48" height="27" rx="3" fill="#2a050d" stroke="#e6bd57" stroke-width="1.2" />
            <text x="60" y="105" text-anchor="middle" font-family="var(--font-mono)" font-size="10" font-weight="700"
                  fill="#f0d283" class="glow">&lt;/&gt;</text>
            <rect x="31" y="115" width="58" height="4" rx="2" fill="#8c6621" />
            <circle cx="45" cy="115" r="4" [attr.fill]="skin" />
            <circle cx="75" cy="115" r="4" [attr.fill]="skin" />
            @for (c of code; track $index) {
              <text [attr.x]="c.x" y="88" font-family="var(--font-mono)" font-size="8" fill="#7fe0a8"
                    class="float motion-reduce:hidden" [style.animation-delay]="c.delay">{{ c.t }}</text>
            }
          }
          @case ('ops') {
            <!-- cuffia con microfono -->
            <circle cx="76" cy="66" r="4" fill="#2a050d" stroke="#e6bd57" stroke-width="1" />
            <path d="M75 70q-1 7-7 8" fill="none" stroke="#2a050d" stroke-width="1.6" />
            <circle cx="67" cy="78" r="1.8" fill="#e6bd57" />
            <!-- server rack -->
            <path d="M48 92q-12 6-14 13" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
            <path d="M72 92q12 6 14 13" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
            <rect x="34" y="92" width="52" height="31" rx="3" fill="#0a2e20" stroke="#74b593" stroke-width="1.2" />
            @for (y of [97, 105, 113]; track y; let i = $index) {
              <rect x="38" [attr.y]="y" width="44" height="6" rx="1" fill="#051a12" />
              <line x1="41" [attr.y1]="y + 3" x2="62" [attr.y2]="y + 3" stroke="#154f37" stroke-width="2" />
              <circle cx="73" [attr.cy]="y + 3" r="1.5" fill="#7fe0a8" class="blink" [style.animation-delay]="i * 0.3 + 's'" />
              <circle cx="78" [attr.cy]="y + 3" r="1.5" fill="#f0d283" class="blink" [style.animation-delay]="i * 0.3 + 0.5 + 's'" />
            }
            <circle cx="34" cy="106" r="4" [attr.fill]="skin" />
            <circle cx="86" cy="106" r="4" [attr.fill]="skin" />
          }
          @case ('sec') {
            <!-- scudo con lucchetto -->
            <path d="M48 92q-10 6-12 12" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
            <path d="M32 92l12 4v10q0 10-12 16q-12-6-12-16V96z" fill="#8c1c2f" stroke="#f0d283" stroke-width="1.5" />
            <path d="M29.5 104v-3a2.5 2.5 0 0 1 5 0v3" fill="none" stroke="#f0d283" stroke-width="1.4" />
            <rect x="28" y="104" width="8" height="7" rx="1" fill="#f0d283" class="glow" />
            <circle cx="40" cy="104" r="4" [attr.fill]="skin" />
            <!-- saluto -->
            <g class="wave">
              <path d="M72 92q12-8 14-20" fill="none" [attr.stroke]="tunic" stroke-width="7" stroke-linecap="round" />
              <circle cx="86" cy="70" r="4" [attr.fill]="skin" />
            </g>
          }
        }
      </svg>

      <p class="-mt-1 text-center leading-tight">
        <span class="block font-mono text-[10px] text-gold-300 lg:text-xs">elf.{{ role() }}</span>
        <span class="hidden font-serif text-sm text-alpine-200 lg:block">{{ info().title }}</span>
      </p>
    </figure>
  `,
  styles: `
    :host { display: block; }
    .bob { animation: bob 3.2s ease-in-out infinite; }
    .sway { transform-box: view-box; transform-origin: 72px 92px; animation: sway 2.6s ease-in-out infinite; }
    .wave { transform-box: view-box; transform-origin: 72px 92px; animation: wave 1.6s ease-in-out infinite; }
    .blink { animation: blink 1.2s steps(1) infinite; }
    .glow { animation: glow 2s ease-in-out infinite; }
    .float { animation: float 2.4s ease-out infinite; opacity: 0; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    @keyframes sway { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-14deg); } }
    @keyframes wave { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(16deg); } }
    @keyframes blink { 50% { opacity: .15; } }
    @keyframes glow { 50% { opacity: .45; } }
    @keyframes float { 0% { opacity: 0; transform: translateY(0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-26px); } }
    @media (prefers-reduced-motion: reduce) {
      .bob, .sway, .wave, .blink, .glow { animation: none; }
    }
  `,
})
export class ElfComponent {
  readonly role = input.required<ElfRole>();
  readonly delay = input('0s');
  readonly info = computed(() => INFO[this.role()]);
  readonly skin = SKIN;
  readonly tunic = TUNIC;
  readonly code = [
    { t: '{ }', x: 38, delay: '0s' },
    { t: '01', x: 56, delay: '0.8s' },
    { t: ';', x: 76, delay: '1.6s' },
  ];
}
