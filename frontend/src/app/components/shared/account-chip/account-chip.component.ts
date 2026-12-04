import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { DEPARTMENTS } from '../../../core/departments';

/**
 * Riquadro dell'utente in alto a destra: chi sei, il tuo reparto (o l'area admin) ed «Esci».
 * Senza accesso mostra «Entra con il PIN».
 */
@Component({
  selector: 'app-account-chip',
  imports: [RouterLink],
  templateUrl: './account-chip.component.html',
  styleUrl: './account-chip.component.scss',
})
export class AccountChipComponent {
  readonly auth = inject(AuthService);
  readonly dept = computed(() => DEPARTMENTS.find((d) => d.slug === this.auth.user()?.dept));
  /** breve saluto dopo l'uscita */
  readonly bye = signal('');

  logout() {
    const name = this.auth.user()?.name ?? '';
    this.auth.logout();
    this.bye.set(`Ciao ${name}, a presto! 👋`);
    setTimeout(() => this.bye.set(''), 3000);
  }
}
