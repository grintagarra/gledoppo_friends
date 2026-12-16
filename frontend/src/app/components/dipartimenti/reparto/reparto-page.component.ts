import { Component, computed, inject, input, signal } from '@angular/core';
import { LightsService } from '../../../core/lights.service';
import { AuthService } from '../../../core/auth.service';
import { RouterLink } from '@angular/router';
import { seeded } from '../../../core/geometry';
import { Person } from '../../../core/models';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { AvatarFaceComponent } from '../../shared/avatar/avatar-face.component';
import { GrinchFaceComponent } from '../../shared/grinch-face/grinch-face.component';
import { SchedaPersonaComponent } from '../../shared/scheda-persona/scheda-persona.component';
import { OffertaIconComponent } from '../../shared/offerta-icon/offerta-icon.component';
import { RepartiNavComponent } from '../reparti-nav/reparti-nav.component';
import { buildInsegna } from './insegna';
import { Reparto } from './reparto.model';
import { SCENES, SceneId } from './scene';

const CONFETTI = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`, delay: `${(i % 5) * 0.06}s`, color: ['#f0d283', '#a8283d', '#7fe0a8', '#fbf3d9'][i % 4], rot: `${(i * 53) % 360}deg`,
}));

const SPARKS = Array.from({ length: 30 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 33.71 + n * 19.19) * 1e4) % 1 + 1) % 1;
  return { left: `${r(1) * 100}%`, size: `${2 + r(2) * 4}px`, duration: `${9 + r(3) * 12}s`, delay: `${-r(4) * 20}s`, drift: `${(r(5) - 0.5) * 80}px` };
});

/**
 * Pagina di un reparto, aperta dal suo QR code (/it, /gare, …), nello stile della home IPM:
 * insegna da luna park con una lampadina per persona, regia luci, ruota «Chi offre…?» e badge "backstage".
 * Grafica e comportamento sono comuni; testi e schede arrivano dal reparto (route data → input `reparto`).
 */
@Component({
  selector: 'app-reparto-page',
  imports: [AvatarComponent, AvatarFaceComponent, GrinchFaceComponent, SchedaPersonaComponent, RepartiNavComponent, OffertaIconComponent, RouterLink],
  templateUrl: './reparto-page.component.html',
  styleUrl: './reparto-page.component.scss',
})
export class RepartoPageComponent {
  readonly svc = inject(LightsService);
  readonly reparto = input.required<Reparto>();
  readonly auth = inject(AuthService);

  /** esce e torna alla finestra del PIN di questo reparto */
  logout() {
    // la pagina resta aperta in sola lettura
    this.auth.logout();
  }

  readonly sparks = SPARKS;
  readonly confetti = CONFETTI;
  readonly dots = Array.from({ length: 12 }, (_, i) => i);
  readonly frame = Array.from({ length: 24 }, (_, i) => i);
  readonly scenes = SCENES;

  /** persone del reparto in ordine di LED: la k-esima è la lampadina k dell'insegna */
  readonly people = computed(() => this.svc.byLed().filter((p) => p.dept === this.reparto().slug));
  readonly onStage = computed(() => this.people().filter((p) => p.on));
  readonly online = computed(() => this.svc.wsConnected() && !!this.svc.device()?.device);

  readonly insegna = computed(() => buildInsegna(this.reparto().insegna, this.people().length));
  readonly bulbs = computed(() => {
    const team = this.people();
    return this.insegna().bulbs.map(([x, y], k) => ({ x, y, person: team[k] }));
  });

  /** Badge con scheda da personaggio; accesso e assenza sono scelti in modo stabile dal nome */
  readonly cards = computed(() => {
    const r = this.reparto();
    return this.people().map((p) => ({
      ...p,
      accesso: r.accessi[seeded(p.name, 1, 0, r.accessi.length)],
      assenza: r.assenze[seeded(p.name, 2, 0, r.assenze.length)],
      profile: r.profili[p.name] ?? r.profiloBase,
    }));
  });

  // --- spegni e riaccendi tutto il reparto
  readonly rebooting = signal(false);
  readonly rebootLog = signal('');

  reboot() {
    const team = this.people();
    if (!team.length || this.rebooting()) return;
    const [start, mid, end] = this.reparto().riavvio.log;
    this.rebooting.set(true);
    this.rebootLog.set(start);
    team.forEach((p) => p.on && this.svc.update(p.id, { on: false }));
    setTimeout(() => this.rebootLog.set(mid), 1200);
    setTimeout(() => {
      team.forEach((p) => this.svc.update(p.id, { on: true }));
      this.rebootLog.set(end);
      this.rebooting.set(false);
      setTimeout(() => this.rebootLog() === end && this.rebootLog.set(''), 4000);
    }, 2600);
  }

  // --- regia luci: ogni scena cambia le luci del reparto una dopo l'altra, sull'albero vero
  readonly playing = signal<SceneId | null>(null);
  readonly sceneLog = signal('');
  /** colori di prima della prima scena, per poterli rimettere (restano solo finché la pagina è aperta) */
  readonly savedColors = signal<Map<number, string> | null>(null);

  playScene(id: SceneId) {
    const team = this.people();
    if (!team.length || this.playing()) return;
    if (!this.savedColors() && id !== 'sipario') this.savedColors.set(new Map(team.map((p) => [p.id, p.color])));
    const scene = SCENES.find((s) => s.id === id)!;
    const done = scene.done.replace('{reparto}', this.reparto().name);
    this.playing.set(id);
    this.sceneLog.set(scene.log);
    team.forEach((p, k) => setTimeout(() => this.svc.update(p.id, scene.patch(p, k, team.length)), k * 140));
    setTimeout(() => {
      this.playing.set(null);
      this.sceneLog.set(done);
      setTimeout(() => this.sceneLog() === done && this.sceneLog.set(''), 3500);
    }, team.length * 140 + 300);
  }

  restoreColors() {
    const saved = this.savedColors();
    if (!saved) return;
    this.people().forEach((p) => saved.has(p.id) && saved.get(p.id) !== p.color && this.svc.update(p.id, { color: saved.get(p.id)! }));
    this.savedColors.set(null);
    this.sceneLog.set('Colori originali ripristinati');
  }

  // --- lampadine dell'insegna: il clic apre la scheda della persona (lì c'è «Accendi/Spegni» per chi può)
  /** persona con la scheda aperta, null = chiusa */
  readonly scheda = signal<number | null>(null);
  readonly schedaIds = computed(() => this.bulbs().map((b) => b.person.id));
  apriScheda(id: number) {
    this.scheda.set(id);
  }
  /** lampadina sotto il mouse (o col focus): il suo volto si vede ingrandito */
  readonly zoomId = signal<number | null>(null);
  /** larghezza dell'etichetta «#LED nome» sotto il volto ingrandito, a occhio dalla lunghezza del testo (font 9.5) */
  labelW(p: { led: number; name: string }) {
    return Math.max(68, 16 + (String(p.led).length + 2 + p.name.length) * 5.7);
  }
  readonly zoomed = computed(() => this.bulbs().find((b) => b.person.id === this.zoomId()) ?? null);

  // --- badge
  readonly party = signal<number | null>(null);

  /** Accende/spegne; se si accende, festa di coriandoli sul badge */
  toggleCard(p: Person) {
    if (!this.auth.canEdit(p.id)) return;
    if (!p.on) {
      this.party.set(p.id);
      setTimeout(() => this.party() === p.id && this.party.set(null), 1200);
    }
    this.svc.toggle(p.id);
  }

  pad(n: number) {
    return n.toString().padStart(3, '0');
  }

  // --- «Chi offre…?»: il server estrae il vincitore (uguale per tutti, finisce nel tabellone della home);
  // la ruota scorre tra le lampadine rallentando e si ferma su di lui. Le luci vere non cambiano.
  readonly spinning = signal(false);
  readonly spot = signal<number | null>(null);
  readonly spinError = signal('');
  /** vincitore salvato per questo reparto (nascosto mentre la ruota gira) */
  readonly saved = computed(() => this.svc.offerte()[this.reparto().slug]);
  readonly winnerId = computed(() => (this.spinning() ? null : (this.saved()?.personId ?? null)));
  readonly spotName = computed(() => this.people().find((p) => p.id === this.spot())?.name ?? '');
  readonly winner = computed(() => (this.spinning() ? '' : (this.saved()?.name ?? '')));

  spin() {
    const team = this.people();
    if (!team.length || this.spinning()) return;
    this.spinning.set(true);
    this.spinError.set('');
    this.svc.spinOfferta(this.reparto().slug).subscribe({
      next: (w) => {
        const target = Math.max(0, team.findIndex((p) => p.id === w.personId));
        let i = Math.floor(Math.random() * team.length);
        // almeno 18 passi, e l'ultimo cade sul vincitore
        const steps = 18 + ((target - i - 18) % team.length + team.length) % team.length;
        const tick = (k: number) => {
          i = (i + 1) % team.length;
          this.spot.set(team[i].id);
          if (k + 1 >= steps) {
            this.spinning.set(false);
            setTimeout(() => this.spot.set(null), 2500);
            return;
          }
          setTimeout(() => tick(k + 1), 60 + k * k * 1.1);
        };
        tick(0);
      },
      error: (err) => {
        this.spinning.set(false);
        this.spinError.set(err.error?.error ?? 'La ruota si è inceppata: riprova');
      },
    });
  }
}
