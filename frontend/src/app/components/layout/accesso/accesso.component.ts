import { Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { DEPARTMENTS } from '../../../core/departments';

/**
 * Finestra del PIN, aperta dai QR code dei reparti (/it → /accesso?r=it).
 * Dal PIN si sa chi è: si apre la pagina del suo reparto (chi gestisce le luci va al reparto del QR).
 */
@Component({
  selector: 'app-accesso',
  host: { '(document:keydown)': 'onKey($event)' },
  templateUrl: './accesso.component.html',
  styleUrl: './accesso.component.scss',
})
export class AccessoComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  /** reparto del QR code (query ?r=) */
  readonly r = input<string>('');

  readonly keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  readonly slots = [0, 1, 2, 3, 4, 5];
  readonly pin = signal('');
  readonly error = signal('');
  readonly checking = signal(false);
  readonly welcome = signal('');

  /** nome del reparto del QR, per il titolo */
  deptName() {
    if (this.r() === 'admin') return 'Admin';
    if (this.r() === 'home') return 'il trenino degli auguri';
    return DEPARTMENTS.find((d) => d.slug === this.r())?.name ?? '';
  }

  press(k: string) {
    if (this.checking() || this.welcome()) return;
    this.error.set('');
    if (k === '⌫') this.pin.update((p) => p.slice(0, -1));
    else if (/^\d$/.test(k) && this.pin().length < 6) this.pin.update((p) => p + k);
    if (this.pin().length === 6) this.submit();
  }

  /** tastiera fisica */
  onKey(e: KeyboardEvent) {
    if (/^\d$/.test(e.key)) this.press(e.key);
    else if (e.key === 'Backspace') this.press('⌫');
  }

  private submit() {
    this.checking.set(true);
    this.auth.login(this.pin()).subscribe({
      next: (s) => {
        this.welcome.set(s.name);
        // dalla home (trenino) si torna alla home; gli admin tornano dove volevano andare; gli altri al proprio reparto
        const target = this.r() === 'home' ? '' : s.admin && this.r() ? this.r() : s.dept;
        setTimeout(() => this.router.navigate(['/' + target], { replaceUrl: true }), 900);
      },
      error: (err) => {
        this.checking.set(false);
        this.pin.set('');
        this.error.set(err.error?.error ?? 'Accesso non riuscito');
      },
    });
  }
}
