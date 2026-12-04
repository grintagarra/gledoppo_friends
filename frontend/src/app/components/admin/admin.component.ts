import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { DEPARTMENTS, SCORTA } from '../../core/departments';
import { LightsService } from '../../core/lights.service';
import { Person } from '../../core/models';
import { LightSettingsComponent } from '../albero/light-settings/light-settings.component';
import { AvatarComponent } from '../shared/avatar/avatar.component';
import { RepartiNavComponent } from '../dipartimenti/reparti-nav/reparti-nav.component';

/**
 * Pagina /admin: solo Jessica, Giuseppe B., Macwell e Victor.
 * Tutte le luci (accendi/spegni, colori, luminosità, effetti), le persone (nome, reparto) e i PIN.
 */
@Component({
  selector: 'app-admin',
  imports: [RouterLink, LightSettingsComponent, AvatarComponent, RepartiNavComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
})
export class AdminComponent {
  readonly svc = inject(LightsService);
  readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly departments = [...DEPARTMENTS, SCORTA];
  readonly deptName = (slug: string) => this.departments.find((d) => d.slug === slug)?.name ?? slug;

  readonly settingsOpen = signal(false);
  readonly online = computed(() => this.svc.wledOnline());
  readonly anyOn = computed(() => this.svc.onCount() > 0);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly fx = computed(() => this.svc.effect().fx);
  readonly fxName = computed(() =>
    this.fx() === 0 ? 'Colori fissi' : (this.svc.effects().find((e) => e.id === this.fx())?.name ?? `#${this.fx()}`),
  );

  // --- persone
  readonly query = signal('');
  readonly deptFilter = signal('tutti');
  readonly people = computed(() => {
    const q = this.query().trim().toLowerCase();
    const d = this.deptFilter();
    return this.svc
      .byLed()
      .filter((p) => d === 'tutti' || p.dept === d)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.led) === q);
  });
  readonly filters = computed(() => {
    const all = this.svc.people();
    return [{ slug: 'tutti', name: 'Tutti', n: all.length }, ...this.departments.map((d) => ({ ...d, n: all.filter((p) => p.dept === d.slug).length }))];
  });

  // --- PIN
  readonly withPin = signal(new Set<number>());
  /** PIN appena generato, mostrato una volta sola */
  readonly newPin = signal<{ id: number; name: string; pin: string } | null>(null);
  readonly pinError = signal('');
  readonly confirmPin = signal<number | null>(null);

  constructor() {
    this.loadPins();
  }

  loadPins() {
    this.http.get<number[]>('/api/admin/pins').subscribe((ids) => this.withPin.set(new Set(ids)));
  }

  /** primo clic chiede conferma, il secondo genera il PIN */
  resetPin(p: Person) {
    if (this.confirmPin() !== p.id) {
      this.confirmPin.set(p.id);
      setTimeout(() => this.confirmPin() === p.id && this.confirmPin.set(null), 4000);
      return;
    }
    this.confirmPin.set(null);
    this.pinError.set('');
    this.http.post<{ id: number; name: string; pin: string }>(`/api/admin/pins/${p.id}`, {}).subscribe({
      next: (r) => {
        this.newPin.set(r);
        this.loadPins();
      },
      error: (err) => this.pinError.set(err.error?.error ?? 'PIN non generato'),
    });
  }

  // --- «Chi offre…?»
  readonly offerte = computed(() => Object.entries(this.svc.offerte()).map(([slug, o]) => ({ slug, name: o.name })));
  readonly confirmReset = signal(false);

  /** primo clic chiede conferma, il secondo azzera tutti i vincitori */
  resetOfferte() {
    if (!this.confirmReset()) {
      this.confirmReset.set(true);
      setTimeout(() => this.confirmReset.set(false), 4000);
      return;
    }
    this.confirmReset.set(false);
    this.svc.resetOfferte().subscribe();
  }

  readonly confirmClearMsg = signal(false);
  readonly clearedMsg = signal('');

  /** primo clic chiede conferma, il secondo azzera tutti i messaggi del trenino */
  clearMessages() {
    if (!this.confirmClearMsg()) {
      this.confirmClearMsg.set(true);
      setTimeout(() => this.confirmClearMsg.set(false), 4000);
      return;
    }
    this.confirmClearMsg.set(false);
    this.svc.clearMessages().subscribe({
      next: ({ cleared }) => this.clearedMsg.set(`${cleared} messaggi tolti dal trenino`),
      error: (err) => this.clearedMsg.set(err.error?.error ?? 'Non è stato possibile azzerare i messaggi'),
    });
    setTimeout(() => this.clearedMsg.set(''), 5000);
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
