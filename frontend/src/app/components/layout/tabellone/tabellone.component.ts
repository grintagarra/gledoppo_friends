import { Component, computed, inject } from '@angular/core';
import { DEPARTMENTS } from '../../../core/departments';
import { LightsService } from '../../../core/lights.service';
import { REPARTI } from '../../dipartimenti/reparti';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { OffertaIconComponent } from '../../shared/offerta-icon/offerta-icon.component';

/**
 * Classifica discreta della home: chi offre cosa, reparto per reparto (gnocchi, aperitivo, panettone…).
 * In cima chi è stato "condannato" per primo, in fondo i reparti ancora salvi.
 * I vincitori li estrae la ruota di ogni pagina reparto; qui si guardano soltanto, per tutti, in tempo reale.
 */
@Component({
  selector: 'app-tabellone',
  imports: [AvatarComponent, OffertaIconComponent],
  templateUrl: './tabellone.component.html',
  styleUrl: './tabellone.component.scss',
})
export class TabelloneComponent {
  private readonly svc = inject(LightsService);

  readonly righe = computed(() => {
    const offerte = this.svc.offerte();
    const people = this.svc.people();
    return REPARTI.map((r) => {
      const o = offerte[r.slug];
      const cosa = r.offerta.domanda.replace(/^Chi offre\s+/i, '').replace(/\?$/, '');
      return {
        slug: r.slug,
        name: DEPARTMENTS.find((d) => d.slug === r.slug)?.name ?? r.name,
        icona: r.offerta.icona,
        /** «gli gnocchi», «l’aperitivo»… dalla domanda «Chi offre gli gnocchi?» */
        cosa,
        Cosa: cosa.charAt(0).toUpperCase() + cosa.slice(1),
        battuta: o ? r.offerta.battuta.replace('{nome}', o.name) : r.offerta.attesa,
        winner: o ? { ...o, person: people.find((p) => p.id === o.personId) } : null,
      };
    }).sort((a, b) => {
      // prima chi offre (dal primo estratto), in fondo i reparti ancora salvi
      if (!a.winner || !b.winner) return Number(!a.winner) - Number(!b.winner);
      return a.winner.at < b.winner.at ? -1 : a.winner.at > b.winner.at ? 1 : 0;
    });
  });
  readonly estratti = computed(() => this.righe().filter((r) => r.winner).length);

  /** «3 dic, 15:42» */
  when(iso: string) {
    const d = new Date(iso);
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  }
}
