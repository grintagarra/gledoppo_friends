import { Component, computed, input } from '@angular/core';
import { Avatar } from '../../../core/models';
import { AvatarFaceComponent } from './avatar-face.component';

export { fotoDi } from './avatar-face.component';

/** Avatar rotondo di una persona (foto o disegno), con lo sfondo tinto dal colore della sua luce */
@Component({
  selector: 'app-avatar',
  imports: [AvatarFaceComponent],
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
  /** nome della persona: se c'è la sua foto in public/volti/ si vede quella al posto del disegno */
  readonly name = input<string | undefined>(undefined);
  readonly background = computed(
    () => `radial-gradient(circle at 50% 35%, ${this.color()}66, #0a2e20 72%)`,
  );
}
