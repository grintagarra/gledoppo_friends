import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AvatarComponent } from '../../shared/avatar/avatar.component';
import { DEPARTMENTS, SCORTA } from '../../../core/departments';
import { LightsService } from '../../../core/lights.service';
import { AuthService } from '../../../core/auth.service';

type Tab = 'effetti' | 'colori' | 'luci';

// Colori rapidi da applicare a tutte le luci
const SWATCHES = [
  { name: 'Oro', color: '#e6bd57' },
  { name: 'Borgogna', color: '#8c1c2f' },
  { name: 'Verde alpino', color: '#2a7a56' },
  { name: 'Bianco caldo', color: '#fff3c4' },
  { name: 'Rosso', color: '#ff2a3a' },
  { name: 'Ghiaccio', color: '#7cc8ff' },
  { name: 'Viola', color: '#a46bff' },
  { name: 'Arancio', color: '#ff8a1f' },
];

// Pannello laterale: effetti WLED, colori e gestione delle singole luci
@Component({
  selector: 'app-light-settings',
  imports: [AvatarComponent],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  templateUrl: './light-settings.component.html',
  styleUrl: './light-settings.component.scss',
})
export class LightSettingsComponent {
  readonly svc = inject(LightsService);
  readonly auth = inject(AuthService);
  readonly open = input(false);
  readonly closed = output();

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'effetti', label: 'Effetti' },
    { id: 'colori', label: 'Colori' },
    { id: 'luci', label: 'Luci' },
  ];
  readonly swatches = SWATCHES;
  readonly tab = signal<Tab>('effetti');
  readonly query = signal('');
  readonly peopleQuery = signal('');
  readonly custom = signal('#e6bd57');
  readonly departments = [...DEPARTMENTS, SCORTA];
  readonly deptFilter = signal('tutti');
  readonly deptFilters = computed(() => {
    const people = this.svc.people();
    return [
      { slug: 'tutti', name: 'tutti', count: people.length },
      ...this.departments.map((d) => ({ slug: d.slug, name: d.slug, count: people.filter((p) => p.dept === d.slug).length })),
    ];
  });

  readonly fx = computed(() => this.svc.effect().fx);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly activeName = computed(() =>
    this.fx() === 0 ? 'Colori fissi' : (this.svc.effects().find((e) => e.id === this.fx())?.name ?? `#${this.fx()}`),
  );
  readonly filteredEffects = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.svc.effects().filter((e) => !q || e.name.toLowerCase().includes(q) || String(e.id) === q);
  });
  readonly filteredPeople = computed(() => {
    const q = this.peopleQuery().trim().toLowerCase();
    const dept = this.deptFilter();
    return this.svc
      .byLed()
      .filter((p) => dept === 'tutti' || p.dept === dept)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.led) === q);
  });

  // --- accesso (solo chi gestisce le luci)
  readonly pin = signal('');
  readonly pinError = signal('');
  readonly checking = signal(false);

  /** solo cifre nel PIN */
  typePin(el: HTMLInputElement) {
    el.value = el.value.replace(/\D/g, '');
    this.pin.set(el.value);
    this.pinError.set('');
  }

  login() {
    if (this.pin().length !== 4 || this.checking()) return;
    this.checking.set(true);
    this.auth.login(this.pin()).subscribe({
      next: () => {
        this.checking.set(false);
        this.pin.set('');
      },
      error: (err) => {
        this.checking.set(false);
        this.pin.set('');
        this.pinError.set(err.error?.error ?? 'Accesso non riuscito');
      },
    });
  }

  pick(fx: number) {
    this.svc.setEffect({ fx });
    // un effetto si vede solo con l'albero acceso
    if (fx > 0 && this.svc.onCount() === 0) this.svc.setAll(true);
  }
}
