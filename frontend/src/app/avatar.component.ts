import { Component, computed, input } from '@angular/core';
import { Avatar } from './models';

const SKIN = '#f2c9a0';
const INK = '#2a050d';

// Avatar natalizio (disegnato su 64x64, inquadrato al centro): tutti i personaggi hanno la testa centrata in (32, 38)
// e gli occhi in (27, 37) / (37, 37), così gli accessori si adattano a qualsiasi personaggio.
@Component({
  selector: 'app-avatar',
  host: { class: 'block overflow-hidden rounded-full', '[style.background]': 'background()' },
  template: `
    <svg viewBox="7 6 50 50" class="block size-full" aria-hidden="true">
      @switch (avatar().kind) {
        @case ('elfo') {
          <polygon points="20,36 10,29 21,43" [attr.fill]="skin" />
          <polygon points="44,36 54,29 43,43" [attr.fill]="skin" />
          <circle cx="32" cy="39" r="13" [attr.fill]="skin" />
          <circle cx="27" cy="37" r="1.9" [attr.fill]="ink" /><circle cx="37" cy="37" r="1.9" [attr.fill]="ink" />
          <circle cx="27.6" cy="36.4" r=".6" fill="#fff" /><circle cx="37.6" cy="36.4" r=".6" fill="#fff" />
          <circle cx="23.5" cy="42" r="2.6" fill="#ff8a9a" opacity=".45" /><circle cx="40.5" cy="42" r="2.6" fill="#ff8a9a" opacity=".45" />
          <path d="M28 44q4 3 8 0" fill="none" [attr.stroke]="ink" stroke-width="1.3" stroke-linecap="round" />
          @if (showHat()) {
            <path d="M18 31Q20 12 38 8q12-2 16 6q-10-1-12 8l4 9z" fill="#2a7a56" />
            <rect x="17" y="28" width="30" height="6" rx="3" fill="#fbf3d9" />
            <circle cx="54" cy="14" r="3.5" fill="#f0d283" />
          }
        }
        @case ('renna') {
          @if (avatar().acc !== 'casco') {
            <path d="M23 28C19 20 17 14 19 7M19 16l-6-4M20 21l-6-1M41 28c4-8 6-14 4-21M45 16l6-4M44 21l6-1"
                  fill="none" stroke="#7a4a2a" stroke-width="2.6" stroke-linecap="round" />
          }
          <ellipse cx="19" cy="32" rx="5" ry="2.6" fill="#8b5a3c" transform="rotate(-30 19 32)" />
          <ellipse cx="45" cy="32" rx="5" ry="2.6" fill="#8b5a3c" transform="rotate(30 45 32)" />
          <ellipse cx="32" cy="39" rx="13" ry="14" fill="#9b6a45" />
          <ellipse cx="32" cy="47" rx="8" ry="6" fill="#d7b08a" />
          <circle cx="27" cy="37" r="1.9" [attr.fill]="ink" /><circle cx="37" cy="37" r="1.9" [attr.fill]="ink" />
          <circle cx="27.6" cy="36.4" r=".6" fill="#fff" /><circle cx="37.6" cy="36.4" r=".6" fill="#fff" />
          <circle cx="32" cy="44" r="3.6" fill="#e0283a" /><circle cx="31" cy="43" r="1" fill="#fff" opacity=".7" />
          <path d="M29 49q3 2 6 0" fill="none" [attr.stroke]="ink" stroke-width="1.2" stroke-linecap="round" />
        }
        @case ('pupazzo') {
          <circle cx="32" cy="39" r="14" fill="#f7f7f7" stroke="#d5e3ea" />
          <circle cx="27" cy="37" r="1.9" fill="#1f1f24" /><circle cx="37" cy="37" r="1.9" fill="#1f1f24" />
          <polygon points="32,40 44,42.5 32,44.5" fill="#f28c28" />
          @for (m of [[27, 46], [30, 48], [34, 48], [37, 46]]; track $index) {
            <circle [attr.cx]="m[0]" [attr.cy]="m[1]" r="1" fill="#1f1f24" />
          }
          <circle cx="23" cy="42" r="2.6" fill="#ff8a9a" opacity=".4" /><circle cx="41" cy="42" r="2.6" fill="#ff8a9a" opacity=".4" />
          @if (showHat()) {
            <rect x="22" y="12" width="20" height="15" rx="1" fill="#1f1f24" />
            <rect x="22" y="22" width="20" height="3" fill="#8c1c2f" />
            <rect x="17" y="26" width="30" height="4" rx="2" fill="#1f1f24" />
          }
        }
        @case ('omino') {
          <circle cx="32" cy="39" r="14" fill="#c0773d" />
          <path d="M21 31l2.2-2 2.2 2 2.2-2 2.2 2 2.2-2 2.2 2 2.2-2 2.2 2 2.2-2 2.2 2" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="27" cy="37" r="2.2" fill="#fff" /><circle cx="37" cy="37" r="2.2" fill="#fff" />
          <circle cx="27" cy="37" r="1.3" fill="#3a1a0a" /><circle cx="37" cy="37" r="1.3" fill="#3a1a0a" />
          <path d="M27 44q5 4 10 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" />
          <circle cx="23" cy="42" r="2.4" fill="#ff8a9a" opacity=".55" /><circle cx="41" cy="42" r="2.4" fill="#ff8a9a" opacity=".55" />
          @if (showHat()) {
            <path d="M32 25l-7-4v8zM32 25l7-4v8z" fill="#c94a5c" /><circle cx="32" cy="25" r="2" fill="#a8283d" />
          }
        }
        @case ('pinguino') {
          <circle cx="32" cy="39" r="15" fill="#1f2a33" />
          <circle cx="27.5" cy="40" r="7.5" fill="#fbfbfb" /><circle cx="36.5" cy="40" r="7.5" fill="#fbfbfb" />
          <ellipse cx="32" cy="45" rx="9" ry="6" fill="#fbfbfb" />
          <circle cx="27" cy="37" r="1.9" [attr.fill]="ink" /><circle cx="37" cy="37" r="1.9" [attr.fill]="ink" />
          <circle cx="27.6" cy="36.4" r=".6" fill="#fff" /><circle cx="37.6" cy="36.4" r=".6" fill="#fff" />
          <polygon points="29,42 35,42 32,46.5" fill="#f2a33a" />
          <circle cx="23.5" cy="43" r="2.2" fill="#ff8a9a" opacity=".45" /><circle cx="40.5" cy="43" r="2.2" fill="#ff8a9a" opacity=".45" />
          @if (showHat()) {
            <path d="M17 31q1-16 15-17 14 1 15 17z" fill="#8c1c2f" />
            <rect x="16" y="28" width="32" height="5" rx="2.5" fill="#fbf3d9" />
            <circle cx="32" cy="13" r="3.5" fill="#fbf3d9" />
          }
        }
        @case ('orso') {
          <circle cx="20" cy="27" r="5" fill="#efe9dd" /><circle cx="44" cy="27" r="5" fill="#efe9dd" />
          <circle cx="20" cy="27" r="2.5" fill="#d9cfc0" /><circle cx="44" cy="27" r="2.5" fill="#d9cfc0" />
          <circle cx="32" cy="39" r="14" fill="#f4efe6" stroke="#ddd3c4" stroke-width=".8" />
          <ellipse cx="32" cy="45" rx="7" ry="5" fill="#fffaf2" />
          <ellipse cx="32" cy="43" rx="3" ry="2.2" fill="#1f1f24" />
          <path d="M30 47q2 1.5 4 0" fill="none" stroke="#1f1f24" stroke-width="1.1" stroke-linecap="round" />
          <circle cx="27" cy="37" r="1.8" fill="#1f1f24" /><circle cx="37" cy="37" r="1.8" fill="#1f1f24" />
          <circle cx="23" cy="42" r="2.4" fill="#ff8a9a" opacity=".4" /><circle cx="41" cy="42" r="2.4" fill="#ff8a9a" opacity=".4" />
        }
        @case ('babbo') {
          <circle cx="32" cy="37" r="12" [attr.fill]="skin" />
          <path d="M19 38q-1 16 13 19 14-3 13-19-5 8-13 7-8 1-13-7z" fill="#fbfbfb" />
          <circle cx="27" cy="36" r="1.8" [attr.fill]="ink" /><circle cx="37" cy="36" r="1.8" [attr.fill]="ink" />
          <circle cx="32" cy="40" r="2" fill="#e8a98a" />
          <path d="M25 43q4-3 7 0 3-3 7 0-4 3-7 1-3 2-7-1z" fill="#fbfbfb" stroke="#dcdcdc" stroke-width=".6" />
          <circle cx="24" cy="40" r="2.2" fill="#ff8a9a" opacity=".5" /><circle cx="40" cy="40" r="2.2" fill="#ff8a9a" opacity=".5" />
          @if (showHat()) {
            <path d="M18 30q4-18 22-18 12 2 14 14l-4 1q-4-7-10-5l6 8z" fill="#b3243a" />
            <rect x="16" y="27" width="32" height="6" rx="3" fill="#fbfbfb" />
            <circle cx="52" cy="27" r="3.5" fill="#fbfbfb" />
          }
        }
        @case ('stella') {
          <polygon [attr.points]="star" fill="#f0d283" stroke="#d4a437" stroke-width="1.2" stroke-linejoin="round" />
          <circle cx="28" cy="36" r="1.6" [attr.fill]="ink" /><circle cx="36" cy="36" r="1.6" [attr.fill]="ink" />
          <path d="M29 40q3 2.5 6 0" fill="none" [attr.stroke]="ink" stroke-width="1.2" stroke-linecap="round" />
          <circle cx="25.5" cy="39" r="1.8" fill="#ff8a9a" opacity=".6" /><circle cx="38.5" cy="39" r="1.8" fill="#ff8a9a" opacity=".6" />
        }
      }

      <!-- accessori -->
      @switch (avatar().acc) {
        @case ('occhiali') {
          <circle cx="27" cy="37" r="4.6" fill="#fff" fill-opacity=".15" stroke="#e6bd57" stroke-width="1.4" />
          <circle cx="37" cy="37" r="4.6" fill="#fff" fill-opacity=".15" stroke="#e6bd57" stroke-width="1.4" />
          <line x1="31.6" y1="37" x2="32.4" y2="37" stroke="#e6bd57" stroke-width="1.4" />
        }
        @case ('cuffie') {
          <path d="M16 38q0-21 16-21t16 21" fill="none" stroke="#741526" stroke-width="3" />
          <rect x="12" y="33" width="7" height="11" rx="3" fill="#2a050d" stroke="#e6bd57" stroke-width=".8" />
          <rect x="45" y="33" width="7" height="11" rx="3" fill="#2a050d" stroke="#e6bd57" stroke-width=".8" />
          <path d="M17 43q2 7 9 7" fill="none" stroke="#2a050d" stroke-width="1.5" />
          <circle cx="26.5" cy="50" r="1.6" fill="#e6bd57" />
        }
        @case ('casco') {
          <path d="M16 31q0-15 16-15t16 15z" fill="#f2b705" stroke="#c48a00" stroke-width=".8" />
          <rect x="30" y="15" width="4" height="16" rx="1" fill="#f7c933" />
          <rect x="13" y="29" width="38" height="4" rx="2" fill="#e0a800" />
        }
        @case ('corona') {
          <path d="M21 23l2-12 5 6 4-8 4 8 5-6 2 12z" fill="#f0d283" stroke="#b4862a" stroke-width=".8" stroke-linejoin="round" />
          <rect x="21" y="21" width="22" height="4" rx="1" fill="#d4a437" />
          <circle cx="32" cy="15" r="1.5" fill="#c94a5c" /><circle cx="25" cy="18" r="1" fill="#7fe0a8" /><circle cx="39" cy="18" r="1" fill="#7fe0a8" />
        }
        @case ('sciarpa') {
          <path d="M15 53q17 9 34 0v6q-17 9-34 0z" fill="#a8283d" />
          <path d="M20 56.5q12 6 24 0" fill="none" stroke="#f0d283" stroke-width="1" stroke-dasharray="2 2" />
          <rect x="38" y="57" width="6" height="10" rx="1" fill="#8c1c2f" transform="rotate(12 41 57)" />
        }
      }

    </svg>
  `,
})
export class AvatarComponent {
  readonly avatar = input.required<Avatar>();
  /** colore della luce: tinge lo sfondo dell'avatar */
  readonly color = input('#e6bd57');

  readonly skin = SKIN;
  readonly ink = INK;
  readonly star = starPoints(32, 37, 21, 10);
  // cappello del personaggio nascosto se l'accessorio sta sulla testa
  readonly showHat = computed(() => !['casco', 'corona', 'cuffie'].includes(this.avatar().acc));
  readonly background = computed(
    () => `radial-gradient(circle at 50% 35%, ${this.color()}66, #0a2e20 72%)`,
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}
