import { Component, input } from '@angular/core';

export type OffertaIcona = 'gnocchi' | 'aperitivo' | 'panettone' | 'colazione' | 'cena' | 'caffe';

/** Disegno di cosa si offre (64×64): gnocchi, spritz, panettone, cornetto, cena, caffè */
@Component({
  selector: 'app-offerta-icon',
  host: { class: 'block' },
  templateUrl: './offerta-icon.component.html',
  styleUrl: './offerta-icon.component.scss',
})
export class OffertaIconComponent {
  readonly kind = input.required<OffertaIcona>();
}
