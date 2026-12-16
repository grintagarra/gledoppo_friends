import { Component, computed, effect, input, signal } from '@angular/core';
import { Avatar } from '../../../core/models';
import { DEPT_HAT, DeptHatComponent } from '../dept-hat/dept-hat.component';

const SKIN = '#f2c9a0';

/** file della foto di una persona: «Giuseppe B.» → volti/giuseppe-b.png (minuscolo, senza accenti, spazi e punti → «-») */
export const fotoDi = (name: string) =>
  `volti/${name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`;

/** foto che non ci sono (404): non le si richiede più finché la pagina resta aperta */
const FOTO_MANCANTI = new Set<string>();
/** id unici dei ritagli rotondi delle foto (uno per volto nella pagina) */
let ultimoClip = 0;
const INK = '#2a050d';

/** carnagione, capelli e occhi delle persone (avatar «donna» e «uomo») */
const SKINS = { chiara: '#f2c9a0', mulatta: '#b0754a' };
const HAIR = { castani: '#5a3119', biondi: '#e2b54a', neri: '#1f140f' };
const EYES = { scuri: INK, verdi: '#3a9a4a', azzurri: '#3b8fd9' };

// Volto dell'avatar, da mettere su un <g> dentro un SVG con viewBox "7 6 50 50" (lo usano app-avatar e le lampadine
// delle insegne): la foto della persona se c'è, altrimenti l'avatar natalizio (disegnato su 64x64, inquadrato al centro): tutti i personaggi hanno la testa centrata in (32, 38)
// e gli occhi in (27, 37) / (37, 37), così gli accessori si adattano a qualsiasi personaggio.
@Component({
  selector: 'g[appAvatarFace]',
  imports: [DeptHatComponent],
  host: { 'aria-hidden': 'true' },
  templateUrl: './avatar-face.component.html',
})
export class AvatarFaceComponent {
  readonly clipId = `volto-foto-${++ultimoClip}`;
  readonly avatar = input.required<Avatar>();
  /** reparto: le persone («donna»/«uomo») portano il cappellino del proprio reparto */
  readonly dept = input<string | undefined>(undefined);
  /** nome della persona: se c'è la sua foto in public/volti/ si vede quella al posto del disegno */
  readonly name = input<string | undefined>(undefined);
  /** raggio del cerchio della foto (l'avatar è largo 50): più piccolo = anello del colore di sfondo più largo */
  readonly fotoR = input(22.5);
  /** cappellino del reparto sopra la foto: in cima alla testa, in proporzione alla foto */
  readonly cappelloFoto = computed(() => {
    const r = this.fotoR();
    return `translate(32 ${(33 - r * 0.71).toFixed(2)}) scale(${(r / 45).toFixed(3)}) translate(-32 -31)`;
  });
  readonly foto = computed(() => {
    const n = this.name();
    if (!n || !['donna', 'uomo'].includes(this.avatar().kind)) return null;
    const src = fotoDi(n);
    return FOTO_MANCANTI.has(src) ? null : src;
  });
  /** foto caricata: nasconde l'avatar disegnato */
  readonly fotoOk = signal(false);

  constructor() {
    // cambia persona → si riparte dal disegno finché non arriva la nuova foto
    effect(() => { this.foto(); this.fotoOk.set(false); });
  }

  fotoMancante() {
    const src = this.foto();
    if (src) FOTO_MANCANTI.add(src);
    this.fotoOk.set(false);
  }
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
}

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}
