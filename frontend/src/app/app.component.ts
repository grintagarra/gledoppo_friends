import { Component, inject } from '@angular/core';
import { LightsService } from './lights.service';
import { TreeComponent } from './tree.component';
import { PeopleListComponent } from './people-list.component';

@Component({
  selector: 'app-root',
  imports: [TreeComponent, PeopleListComponent],
  template: `
    <header>
      <h1>🎄 Albero di Natale</h1>
      <div class="status">
        <span [class.ok]="svc.wsConnected()">Server</span>
        <span [class.ok]="svc.device()?.mqtt">MQTT</span>
        <span [class.ok]="svc.device()?.device">Albero</span>
      </div>
    </header>

    <main>
      <section class="tree-panel">
        <app-tree />
        <p class="count">{{ svc.onCount() }} / {{ svc.people().length }} luci accese</p>
      </section>

      <section class="side">
        <div class="controls">
          <button (click)="svc.setAll(true)">Accendi tutte</button>
          <button (click)="svc.setAll(false)">Spegni tutte</button>
          <label class="bri">
            Luminosità
            <input type="range" min="1" max="255" [value]="svc.brightness()"
                   (change)="svc.setBrightness(+$any($event.target).value)" />
          </label>
        </div>
        <app-people-list />
      </section>
    </main>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100vh; }
    header { display: flex; justify-content: space-between; align-items: center;
             padding: .8rem 1.5rem; border-bottom: 1px solid var(--line); }
    h1 { font-size: 1.25rem; margin: 0; }
    .status { display: flex; gap: .5rem; font-size: .8rem; }
    .status span { padding: .2rem .6rem; border-radius: 99px; background: #3a1f1d; color: #f2a7a0; }
    .status span.ok { background: #1d3a26; color: #9be3b0; }
    main { flex: 1; display: grid; grid-template-columns: 1fr 420px; min-height: 0; }
    .tree-panel { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 1rem; }
    .count { color: var(--muted); margin: .5rem 0 0; }
    .side { background: var(--panel); border-left: 1px solid var(--line); padding: 1rem;
            display: flex; flex-direction: column; min-height: 0; }
    .controls { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-bottom: 1rem; }
    .bri { display: flex; align-items: center; gap: .5rem; color: var(--muted); font-size: .9rem; }
    @media (max-width: 900px) {
      main { grid-template-columns: 1fr; overflow: auto; }
      .side { border-left: none; border-top: 1px solid var(--line); }
    }
  `,
})
export class AppComponent {
  svc = inject(LightsService);
}
