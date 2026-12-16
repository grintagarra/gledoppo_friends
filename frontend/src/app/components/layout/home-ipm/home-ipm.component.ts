import { AvatarFaceComponent } from '../../shared/avatar/avatar-face.component';
import { GrinchFaceComponent } from '../../shared/grinch-face/grinch-face.component';
import { SchedaPersonaComponent } from '../../shared/scheda-persona/scheda-persona.component';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEPARTMENTS } from '../../../core/departments';
import { RepartiNavComponent } from '../../dipartimenti/reparti-nav/reparti-nav.component';
import { LightSettingsComponent } from '../../albero/light-settings/light-settings.component';
import { LightsService } from '../../../core/lights.service';
import { AuthService } from '../../../core/auth.service';
import { Person } from '../../../core/models';
import { Pt, spread } from '../../../core/geometry';
import { SlittaComponent } from '../slitta/slitta.component';
import { GrinchListaComponent } from '../grinch-lista/grinch-lista.component';
import { AccountChipComponent } from '../../shared/account-chip/account-chip.component';
import { TreninoComponent } from '../trenino/trenino.component';
import { MAX_INPUT_MB, shrinkPhoto } from '../../../core/photo';

// Home "IPM": al posto dell'albero le lettere aziendali in stile insegna da luna park, color bordeaux.
// Sulle lettere ci sono 32 lampadine: una per persona (scorta escluse), in ordine di LED.

// linea centrale di ogni lettera (la stessa usata per disegnarla) e quante lampadine porta
const LETTERS: { d: string; pts: Pt[]; bulbs: number }[] = [
  { d: 'M60 40V220', pts: [[60, 220], [60, 40]], bulbs: 8 },
  {
    d: 'M150 220V40H215A55 55 0 0 1 215 150H175',
    pts: [
      [150, 220], [150, 40], [215, 40],
      ...Array.from({ length: 31 }, (_, i): Pt => {
        const a = ((i + 1) / 32) * Math.PI;
        return [215 + 55 * Math.sin(a), 95 - 55 * Math.cos(a)];
      }),
      [215, 150], [175, 150],
    ],
    bulbs: 11,
  },
  { d: 'M345 220V40L435 150L525 40V220', pts: [[345, 220], [345, 40], [435, 150], [525, 40], [525, 220]], bulbs: 13 },
];

const BULBS = LETTERS.flatMap((l) => spread(l.pts, l.bulbs)).map(([x, y], index) => ({ x, y, index }));

const SPARKS = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 33.71 + n * 19.19) * 1e4) % 1 + 1) % 1;
  return { left: `${r(1) * 100}%`, size: `${2 + r(2) * 4}px`, duration: `${9 + r(3) * 12}s`, delay: `${-r(4) * 20}s`, drift: `${(r(5) - 0.5) * 80}px` };
});


@Component({
  selector: 'app-home-ipm',
  imports: [RouterLink, AvatarFaceComponent, GrinchFaceComponent, SchedaPersonaComponent, LightSettingsComponent, SlittaComponent, GrinchListaComponent, AccountChipComponent, TreninoComponent, RepartiNavComponent],
  templateUrl: './home-ipm.component.html',
  styleUrl: './home-ipm.component.scss',
})
export class HomeIpmComponent {
  readonly svc = inject(LightsService);
  readonly departments = DEPARTMENTS;
  readonly letters = LETTERS;
  readonly sparks = SPARKS;
  readonly year = new Date().getFullYear();
  readonly settingsOpen = signal(false);

  readonly text = signal('');
  readonly sending = signal(false);
  readonly notice = signal('');
  readonly error = signal('');

  // --- foto del messaggio (facoltativa, una sola): diventa la cartolina in cima al vagone
  /** foto già rimpicciolita (data URL JPEG), null = nessuna */
  readonly photo = signal<string | null>(null);
  readonly photoName = signal('');
  readonly photoBusy = signal(false);
  readonly photoDrag = signal(false);
  readonly maxPhotoMb = MAX_INPUT_MB;
  async takePhoto(file: File | null | undefined) {
    this.photoDrag.set(false);
    if (!file) return;
    this.error.set('');
    this.photoBusy.set(true);
    try {
      this.photo.set(await shrinkPhoto(file));
      this.photoName.set(file.name);
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.photoBusy.set(false);
    }
  }
  pickPhoto(ev: Event) {
    const input = ev.target as HTMLInputElement;
    this.takePhoto(input.files?.[0]);
    input.value = ''; // la stessa foto si può riscegliere dopo averla tolta
  }
  dropPhoto(ev: DragEvent) {
    ev.preventDefault();
    this.takePhoto(ev.dataTransfer?.files?.[0]);
  }
  removePhoto() {
    this.photo.set(null);
    this.photoName.set('');
  }

  readonly anyOn = computed(() => this.bulbs().some((b) => b.person?.on));
  readonly onCount = computed(() => this.bulbs().filter((b) => b.person?.on).length);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly auth = inject(AuthService);
  readonly online = computed(() => this.svc.wsConnected() && !!this.svc.device()?.device);
  readonly fxActive = computed(() => this.svc.effect().fx > 0);
  /** Lampadina k ↔ k-esima persona (in ordine di LED). Le luci di scorta non vanno sull'insegna IPM. */
  readonly bulbs = computed(() => {
    const people = this.svc.byLed().filter((p) => p.dept !== 'scorta');
    return BULBS.map((b) => ({ ...b, person: people[b.index] as Person | undefined }));
  });

  // --- lampadine: il clic apre la scheda della persona (lì c'è «Accendi/Spegni» per chi può)
  /** persona con la scheda aperta, null = chiusa */
  readonly scheda = signal<number | null>(null);
  readonly schedaIds = computed(() => this.bulbs().flatMap((b) => (b.person ? [b.person.id] : [])));
  apriScheda(person: Person | undefined) {
    if (person) this.scheda.set(person.id);
  }
  /** lampadina sotto il mouse (o col focus): il suo volto si vede ingrandito */
  readonly zoomId = signal<number | null>(null);
  /** larghezza dell'etichetta «#LED nome» sotto il volto ingrandito, a occhio dalla lunghezza del testo (font 9.5) */
  labelW(p: { led: number; name: string }) {
    return Math.max(68, 16 + (String(p.led).length + 2 + p.name.length) * 5.7);
  }
  readonly zoomed = computed(() => {
    const b = this.bulbs().find((x) => x.person && x.person.id === this.zoomId());
    return b?.person ? { x: b.x, y: b.y, person: b.person } : null;
  });

  send() {
    const text = this.text().trim();
    if (!text || this.sending()) return;
    this.sending.set(true);
    this.error.set('');
    this.svc.sendMessage(text, this.photo()).subscribe({
      next: (m) => {
        this.text.set('');
        this.removePhoto();
        this.sending.set(false);
        // il backend copre le parolacce con #: lo dico a chi ha scritto
        this.notice.set(
          m.grinch
            ? 'Sei stato un Grinch! 🟢 C’era una parolaccia: il tuo augurio parte tutto coperto di ###'
            : 'Partito! 🎉 Guarda le 4 tappe qui sopra: tra un attimo il tuo augurio è sul treno',
        );
        setTimeout(() => this.notice.set(''), 5000);
      },
      error: (e) => {
        this.sending.set(false);
        this.error.set(e?.error?.error ?? 'Messaggio non inviato, riprova');
      },
    });
  }
}
