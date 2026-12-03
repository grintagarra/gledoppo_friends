import { Directive, computed, inject, signal } from '@angular/core';
import { LightsService } from './lights.service';

// Logica comune alle pagine del reparto IT (/it e /template/4/it): cambiano solo grafica e testi di contorno.

/** numero pseudo-casuale stabile a partire dal nome, così le "statistiche" non cambiano a ogni visita */
export function seeded(name: string, salt: number, min: number, max: number) {
  let h = salt * 2654435761;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 2246822519);
  return (min + (((h >>> 0) % 1000) / 1000) * (max - min)) | 0;
}

const CLEARANCE = ['root', 'sudo', 'admin del camino', 'superuser', 'god mode', 'read-write-execute'];
const OFFLINE = [
  'probabilmente in riunione',
  'sta aggiornando i driver',
  'in pausa caffè (critica)',
  'sta leggendo la documentazione',
  'in call, microfono spento',
  'sta riavviando qualcosa',
];
export const IT_FAQ = [
  { q: 'Hai provato a spegnere e riaccendere?', a: 'Sì. Funziona anche con le luci: c’è un pulsante apposta qui sopra.' },
  { q: 'Da me non funziona.', a: 'Da noi funziona. Apriamo un ticket e ne parliamo davanti a un panettone.' },
  { q: 'È urgente?', a: 'Tutto è urgente a dicembre. La priorità sale del 40% se porti il torrone.' },
  { q: 'Posso installare questo programma?', a: 'Puoi chiederlo a Babbo Natale. Noi intanto controlliamo la licenza.' },
];

@Directive()
export abstract class ItTeamBase {
  readonly svc = inject(LightsService);
  readonly faq = IT_FAQ;
  readonly rebooting = signal(false);
  readonly rebootLog = signal('');

  readonly people = computed(() => this.svc.byLed().filter((p) => p.dept === 'it'));
  readonly onCount = computed(() => this.people().filter((p) => p.on).length);
  readonly online = computed(() => this.svc.wsConnected() && !!this.svc.device()?.device);

  readonly badges = computed(() =>
    this.people().map((p) => ({
      ...p,
      clearance: CLEARANCE[seeded(p.name, 1, 0, CLEARANCE.length)],
      offline: OFFLINE[seeded(p.name, 2, 0, OFFLINE.length)],
      stats: [
        { label: 'caffè/giorno', value: seeded(p.name, 3, 2, 8) },
        { label: 'tab aperte', value: seeded(p.name, 4, 14, 99) },
        { label: '«da me va»', value: seeded(p.name, 5, 3, 42) },
      ],
    })),
  );

  readonly kpis = computed(() => {
    const n = this.people().length;
    return [
      { label: 'team', value: n, note: 'persone (più un rubber duck)' },
      { label: 'luci accese', value: `${this.onCount()}/${n}`, note: 'il resto è in standby' },
      { label: 'caffè stimati', value: this.people().reduce((s, p) => s + seeded(p.name, 3, 2, 8), 0), note: 'al giorno, per difetto' },
      { label: 'ticket chiusi', value: '∞', note: 'molti con «non riproducibile»' },
    ];
  });

  /** Il classico dell'IT: spegne tutte le luci del reparto e dopo un attimo le riaccende */
  reboot() {
    const team = this.people();
    if (!team.length || this.rebooting()) return;
    this.rebooting.set(true);
    this.rebootLog.set('$ sudo shutdown -r now');
    team.forEach((p) => p.on && this.svc.update(p.id, { on: false }));
    setTimeout(() => this.rebootLog.set('aggiornamento 1 di 47… scherzo'), 1200);
    setTimeout(() => {
      team.forEach((p) => this.svc.update(p.id, { on: true }));
      this.rebootLog.set('✓ riavvio completato. Il problema era il cavo.');
      this.rebooting.set(false);
      setTimeout(() => this.rebootLog.set(''), 4000);
    }, 2600);
  }

  pad(n: number) {
    return n.toString().padStart(3, '0');
  }
}
