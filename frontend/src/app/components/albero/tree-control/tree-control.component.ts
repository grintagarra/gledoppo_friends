import { Component, computed, inject, output } from '@angular/core';
import { LightsService } from '../../../core/lights.service';

// Pannello che comanda le luci reali dell'albero (Gledopto/WLED) tramite il backend
@Component({
  selector: 'app-tree-control',
  templateUrl: './tree-control.component.html',
  styleUrl: './tree-control.component.scss',
})
export class TreeControlComponent {
  readonly svc = inject(LightsService);
  readonly openSettings = output();

  readonly anyOn = computed(() => this.svc.onCount() > 0);
  readonly percent = computed(() => Math.round((this.svc.brightness() / 255) * 100));
  readonly status = computed(() => {
    const d = this.svc.device();
    const srv = { label: 'srv', ok: this.svc.wsConnected(), title: 'Backend' };
    // via HTTP basta sapere se la centralina risponde; via MQTT servono broker e centralina
    if (d?.mode === 'http') return [srv, { label: 'wled', ok: d.device, title: `Centralina ${d.target}` }];
    return [srv, { label: 'mqtt', ok: !!d?.link, title: 'Broker MQTT' }, { label: 'albero', ok: !!d?.device, title: 'Centralina' }];
  });

  togglePower() {
    this.svc.setAll(!this.anyOn());
  }
}
