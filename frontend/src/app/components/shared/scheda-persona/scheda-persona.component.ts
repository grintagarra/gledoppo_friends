import { Component, computed, inject, input, model, output } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { DEPARTMENTS, DEPT_COLOR } from '../../../core/departments';
import { LightsService } from '../../../core/lights.service';
import { Person } from '../../../core/models';
import { REPARTI } from '../../dipartimenti/reparti';
import { Profilo } from '../../dipartimenti/reparto/reparto.model';
import { AvatarComponent } from '../avatar/avatar.component';

/** carta da regalo e nastro per reparto (regali della slitta e testata della scheda) */
export const WRAP: Record<string, { box: string; lid: string; ribbon: string }> = {
  it: { box: DEPT_COLOR['it'], lid: '#a11f33', ribbon: '#f0d283' },
  'mkt-qa': { box: DEPT_COLOR['mkt-qa'], lid: '#17704a', ribbon: '#f0d283' },
  'area-tecnica': { box: DEPT_COLOR['area-tecnica'], lid: '#1d4f8f', ribbon: '#f6e4ad' },
  gare: { box: DEPT_COLOR['gare'], lid: '#c48d1a', ribbon: '#a8283d' },
  amministrazione: { box: DEPT_COLOR['amministrazione'], lid: '#763890', ribbon: '#f6e4ad' },
  owner: { box: DEPT_COLOR['owner'], lid: '#ddd6c4', ribbon: '#c0273d' },
};

/** tutto quello che la scheda mostra di una persona */
export interface SchedaDati {
  person: Person;
  dept: string;
  deptName: string;
  pass: string;
  profile: Profilo;
  wrap: { box: string; lid: string; ribbon: string };
}

/** testi della scheda di una persona: quelli della pagina del suo reparto */
export function schedaDi(person: Person): SchedaDati {
  const d = DEPARTMENTS.find((x) => x.slug === person.dept);
  const r = REPARTI.find((x) => x.slug === person.dept);
  const deptName = d?.name ?? person.dept;
  return {
    person,
    dept: person.dept,
    deptName,
    pass: r?.pass ?? deptName,
    profile: r?.profili[person.name] ?? r?.profiloBase ?? { classe: deptName, power: '', weakness: '' },
    wrap: WRAP[person.dept] ?? WRAP['it'],
  };
}

/**
 * Scheda di una persona, in una finestra sopra la pagina: foto o avatar, nome, reparto, classe, descrizione, superpotere
 * e kryptonite; ‹ › (o ← →) per passare alle altre persone di `ids`, Esc / ✕ / clic fuori per chiudere.
 * Con `comandi` chi può comandare quella luce (la propria con il PIN, tutte gli amministratori) ha «Accendi/Spegni».
 * La aprono i regali della slitta e le lampadine delle insegne (home e reparti).
 */
@Component({
  selector: 'app-scheda-persona',
  imports: [AvatarComponent],
  host: { '(document:keydown)': 'onKey($event)' },
  templateUrl: './scheda-persona.component.html',
  styleUrl: './scheda-persona.component.scss',
})
export class SchedaPersonaComponent {
  private readonly svc = inject(LightsService);
  readonly auth = inject(AuthService);

  /** persone tra cui si scorre, in ordine (id) */
  readonly ids = input.required<number[]>();
  /** persona aperta (id), null = chiusa */
  readonly selected = model<number | null>(null);
  /** mostra «Accendi/Spegni» a chi può comandare la luce */
  readonly comandi = input(true);
  /** parola per il contatore e i pulsanti, es. «Regalo» */
  readonly etichetta = input('Persona');
  /** ogni volta che si apre la scheda di qualcuno (id) */
  readonly shown = output<number>();

  readonly current = computed(() => {
    const id = this.selected();
    const p = id === null ? undefined : this.svc.people().find((x) => x.id === id);
    return p ? schedaDi(p) : null;
  });
  readonly index = computed(() => this.ids().indexOf(this.selected() ?? -1));
  readonly canEdit = computed(() => {
    const g = this.current();
    return this.comandi() && !!g && this.auth.canEdit(g.person.id);
  });

  step(delta: number) {
    const ids = this.ids();
    const i = this.index();
    if (!ids.length) return;
    const id = ids[(Math.max(i, 0) + delta + ids.length) % ids.length];
    this.selected.set(id);
    this.shown.emit(id);
  }

  toggle() {
    const g = this.current();
    if (g && this.canEdit() && this.svc.wsConnected()) this.svc.toggle(g.person.id);
  }

  readonly connected = computed(() => this.svc.wsConnected());

  close() {
    this.selected.set(null);
  }

  onKey(e: KeyboardEvent) {
    if (this.selected() === null) return;
    if (e.key === 'Escape') this.close();
    else if (e.key === 'ArrowRight') this.step(1);
    else if (e.key === 'ArrowLeft') this.step(-1);
  }
}
