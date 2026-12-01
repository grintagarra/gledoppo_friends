import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppState, Person, WsMessage } from './models';

@Injectable({ providedIn: 'root' })
export class LightsService {
  private http = inject(HttpClient);

  readonly state = signal<AppState | null>(null);
  readonly wsConnected = signal(false);

  readonly people = computed(() => this.state()?.people ?? []);
  readonly brightness = computed(() => this.state()?.brightness ?? 128);
  readonly device = computed(() => this.state()?.device);
  readonly onCount = computed(() => this.people().filter((p) => p.on).length);

  constructor() {
    this.http.get<AppState>('/api/state').subscribe((s) => this.state.set(s));
    this.connectWs();
  }

  toggle(id: number) {
    this.patchLocal(id, (p) => ({ ...p, on: !p.on }));
    this.http.post(`/api/people/${id}/toggle`, {}).subscribe();
  }

  update(id: number, patch: Partial<Pick<Person, 'name' | 'color' | 'on' | 'led'>>) {
    this.patchLocal(id, (p) => ({ ...p, ...patch }));
    this.http.patch(`/api/people/${id}`, patch).subscribe();
  }

  setAll(on: boolean) {
    this.http.post('/api/all', { on }).subscribe();
  }

  setBrightness(value: number) {
    this.http.put('/api/brightness', { value }).subscribe();
  }

  /** Aggiornamento ottimistico: la UI risponde subito, il WebSocket conferma. */
  private patchLocal(id: number, fn: (p: Person) => Person) {
    this.state.update((s) =>
      s ? { ...s, people: s.people.map((p) => (p.id === id ? fn(p) : p)) } : s,
    );
  }

  private connectWs() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onopen = () => this.wsConnected.set(true);
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data) as WsMessage;
      if (msg.type === 'state') this.state.set(msg.data);
      if (msg.type === 'device') this.state.update((s) => (s ? { ...s, device: msg.data } : s));
    };
    ws.onclose = () => {
      this.wsConnected.set(false);
      setTimeout(() => this.connectWs(), 2000);
    };
  }
}
