import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { LightsService } from '../../../core/lights.service';
import { GrinchFaceComponent } from '../../shared/grinch-face/grinch-face.component';
import { TabelloneComponent } from '../tabellone/tabellone.component';

/**
 * Il Grinch con la lista: sbuca dal bordo in basso a sinistra della home, tiene in mano la pergamena di
 * «Chi offre cosa». Al clic si apre di lato la classifica (non invadente). Quando arriva un nuovo verdetto salta.
 */
@Component({
  selector: 'app-grinch-lista',
  imports: [GrinchFaceComponent, TabelloneComponent],
  host: { '(document:keydown.escape)': 'open.set(false)' },
  templateUrl: './grinch-lista.component.html',
  styleUrl: './grinch-lista.component.scss',
})
export class GrinchListaComponent {
  private readonly svc = inject(LightsService);

  readonly open = signal(false);
  readonly count = computed(() => Object.keys(this.svc.offerte()).length);
  /** nuovo verdetto non ancora visto */
  readonly news = signal(false);
  private last = -1;

  constructor() {
    effect(() => {
      const n = this.count();
      if (!this.svc.offerteReady()) return;
      untracked(() => {
        if (this.last >= 0 && n > this.last && !this.open()) this.news.set(true);
        this.last = n;
      });
    });
  }

  toggle() {
    this.open.update((o) => !o);
    if (this.open()) this.news.set(false);
  }
}
