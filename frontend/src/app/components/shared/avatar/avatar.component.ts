import { Component, computed, input } from '@angular/core';
import { Avatar } from '../../../core/models';
import { DEPT_HAT, DeptHatComponent } from '../dept-hat/dept-hat.component';

const SKIN = '#f2c9a0';
const INK = '#2a050d';

/** carnagione, capelli e occhi delle persone (avatar «donna» e «uomo») */
const SKINS = { chiara: '#f2c9a0', mulatta: '#b0754a' };
const HAIR = { castani: '#5a3119', biondi: '#e2b54a', neri: '#1f140f' };
const EYES = { scuri: INK, verdi: '#3a9a4a', azzurri: '#3b8fd9' };

// Avatar natalizio (disegnato su 64x64, inquadrato al centro): tutti i personaggi hanno la testa centrata in (32, 38)
// e gli occhi in (27, 37) / (37, 37), così gli accessori si adattano a qualsiasi personaggio.
@Component({
  selector: 'app-avatar',
  imports: [DeptHatComponent],
  host: { class: 'block overflow-hidden rounded-full', '[style.background]': 'background()' },
  templateUrl: './avatar.component.html',
  styleUrl: './avatar.component.scss',
})
export class AvatarComponent {
  readonly avatar = input.required<Avatar>();
  /** colore della luce: tinge lo sfondo dell'avatar */
  readonly color = input('#e6bd57');
  /** reparto: le persone («donna»/«uomo») portano il cappellino del proprio reparto */
  readonly dept = input<string | undefined>(undefined);
  /** cappellino del reparto (null = nessuno: cappello natalizio del personaggio) */
  readonly hat = computed(() => (['donna', 'uomo'].includes(this.avatar().kind) ? DEPT_HAT[this.dept() ?? ''] ?? null : null));

  readonly skin = SKIN;
  readonly skinColor = computed(() => SKINS[this.avatar().skin ?? 'chiara'] ?? SKIN);
  readonly hairColor = computed(() => HAIR[this.avatar().hair ?? 'castani'] ?? HAIR.castani);
  /** occhi colorati: iride del colore e pupilla scura; occhi scuri come prima */
  readonly eyeColor = computed(() => EYES[this.avatar().eyes ?? 'scuri'] ?? INK);
  readonly coloredEyes = computed(() => !!this.avatar().eyes && this.avatar().eyes !== 'scuri');
  readonly ink = INK;
  readonly star = starPoints(32, 37, 21, 10);
  // cappello del personaggio nascosto se l'accessorio sta sulla testa
  readonly showHat = computed(() => !this.hat() && !['casco', 'corona'].includes(this.avatar().acc));
  /** casco e corona come accessori solo se non c'è il cappellino del reparto */
  readonly acc = computed(() => (this.hat() && ['casco', 'corona'].includes(this.avatar().acc) ? '' : this.avatar().acc));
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
