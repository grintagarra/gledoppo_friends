import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEPARTMENTS, DEPT_COLOR } from '../../../core/departments';
import { LightsService } from '../../../core/lights.service';
import { DEPT_HAT, DeptHat, DeptHatComponent } from '../../shared/dept-hat/dept-hat.component';

interface Pallina {
  slug: string;
  name: string;
  link: string;
  color: string;
  hat: DeptHat | null;
  on: number;
  total: number;
}

/**
 * Menu dei reparti a festone: una ghirlanda con le lucine e, appese, le palline dell'albero.
 * Ogni pallina porta il cappellino del suo reparto (lo stesso degli avatar) e ha una faccina:
 * sveglia se nel reparto c'è almeno una luce accesa, addormentata se sono tutte spente.
 * La prima pallina (IPM, con la stella) torna alla home. Tutti i reparti si possono guardare.
 */
@Component({
  selector: 'app-reparti-nav',
  imports: [RouterLink, DeptHatComponent],
  templateUrl: './reparti-nav.component.html',
  styleUrl: './reparti-nav.component.scss',
})
export class RepartiNavComponent {
  private readonly svc = inject(LightsService);
  /** slug del reparto aperto, evidenziato */
  readonly current = input<string>('');

  /** lucine della ghirlanda sopra ogni pallina */
  readonly bulbs = ['#ff5a5a', '#f0d283', '#5ad17f', '#5aa8ff'];

  readonly palline = computed<Pallina[]>(() => {
    const people = this.svc.people();
    const ipm: Pallina = {
      slug: '', name: 'IPM', link: '/', color: '#8e1b31', hat: null,
      on: this.svc.onCount(), total: people.length,
    };
    // stesso ordine dei regali della slitta: per LED crescente (dal LED più basso di ogni reparto)
    const minLed = (slug: string) => Math.min(Infinity, ...people.filter((p) => p.dept === slug).map((p) => p.led));
    const depts = [...DEPARTMENTS].sort((a, b) => minLed(a.slug) - minLed(b.slug));
    return [
      ipm,
      ...depts.map((d) => {
        const team = people.filter((p) => p.dept === d.slug);
        return {
          slug: d.slug, name: d.name, link: '/' + d.slug, color: DEPT_COLOR[d.slug] ?? '#a8283d', hat: DEPT_HAT[d.slug] ?? null,
          on: team.filter((p) => p.on).length, total: team.length,
        };
      }),
    ];
  });
}
