import { Component, computed, inject, signal } from '@angular/core';
import { LightsService } from './lights.service';

@Component({
  selector: 'app-people-list',
  template: `
    <input class="search" placeholder="Cerca persona…" [value]="query()"
           (input)="query.set($any($event.target).value)" />

    <ul>
      @for (p of filtered(); track p.id) {
        <li [class.on]="p.on">
          <span class="led">#{{ p.led }}</span>
          <input class="name" [value]="p.name"
                 (change)="svc.update(p.id, { name: $any($event.target).value })" />
          <input type="color" [value]="p.color"
                 (change)="svc.update(p.id, { color: $any($event.target).value })" />
          <label class="switch">
            <input type="checkbox" [checked]="p.on" (change)="svc.toggle(p.id)" />
            <span></span>
          </label>
        </li>
      } @empty {
        <li class="empty">Nessuna persona trovata</li>
      }
    </ul>
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 0; }
    .search { width: 100%; padding: .55rem .75rem; border-radius: 8px; border: 1px solid var(--line);
              background: var(--bg); color: var(--text); margin-bottom: .75rem; }
    ul { list-style: none; margin: 0; padding: 0; overflow: auto; scrollbar-color: #33463a transparent; }
    li { display: flex; align-items: center; gap: .6rem; padding: .4rem .25rem; border-bottom: 1px solid var(--line); }
    li.on .name { color: var(--text); }
    .led { width: 2.4rem; color: var(--muted); font-variant-numeric: tabular-nums; font-size: .85rem; }
    .name { flex: 1; min-width: 0; background: transparent; border: 1px solid transparent; color: var(--muted);
            padding: .3rem .4rem; border-radius: 6px; }
    .name:focus { border-color: var(--line); outline: none; color: var(--text); }
    input[type=color] { width: 30px; height: 30px; border: none; background: none; padding: 0; cursor: pointer; }
    .switch { position: relative; width: 40px; height: 22px; flex-shrink: 0; }
    .switch input { opacity: 0; width: 0; height: 0; }
    .switch span { position: absolute; inset: 0; background: #33463a; border-radius: 22px; transition: .2s; cursor: pointer; }
    .switch span::before { content: ''; position: absolute; width: 16px; height: 16px; left: 3px; top: 3px;
                           background: #fff; border-radius: 50%; transition: .2s; }
    .switch input:checked + span { background: var(--accent); }
    .switch input:checked + span::before { transform: translateX(18px); }
    .empty { color: var(--muted); justify-content: center; }
  `,
})
export class PeopleListComponent {
  svc = inject(LightsService);
  query = signal('');
  filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.svc.people().filter((p) => !q || p.name.toLowerCase().includes(q));
  });
}
