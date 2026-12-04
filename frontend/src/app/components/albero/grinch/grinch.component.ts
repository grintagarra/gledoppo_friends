import { Component, computed, input } from '@angular/core';

export type GrinchRole = 'qa' | 'dev' | 'ops' | 'sec';

const INFO: Record<GrinchRole, { title: string; short: string; long: string }> = {
  qa: { title: 'Controllo Qualità', short: 'test ✓', long: '✓ 0 bug trovati' },
  dev: { title: 'Sviluppo', short: 'git push', long: '$ git push origin natale' },
  ops: { title: 'Sistemi', short: 'up 100%', long: 'uptime: 100%' },
  sec: { title: 'Sicurezza', short: 'fw: ON', long: 'firewall: ON' },
};

const FUR = '#5a9e35';
const HAND = '#4e8f2c';

// Grinch informatico: corpo comune + attrezzo diverso per ogni ruolo
@Component({
  selector: 'app-grinch',
  templateUrl: './grinch.component.html',
  styleUrl: './grinch.component.scss',
})
export class GrinchComponent {
  readonly role = input.required<GrinchRole>();
  readonly delay = input('0s');
  readonly info = computed(() => INFO[this.role()]);
  readonly fur = FUR;
  readonly hand = HAND;
  readonly code = [
    { t: '{ }', x: 38, delay: '0s' },
    { t: '01', x: 56, delay: '0.8s' },
    { t: ';', x: 76, delay: '1.6s' },
  ];
}
