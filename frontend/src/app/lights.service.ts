import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppState, Effect, Message, NamedItem, Person, WsMessage } from './models';

@Injectable({ providedIn: 'root' })
export class LightsService {
  private http = inject(HttpClient);

  readonly state = signal<AppState | null>(null);
  readonly wsConnected = signal(false);
  readonly effects = signal<NamedItem[]>([]);
  readonly palettes = signal<NamedItem[]>([]);
  readonly messages = signal<Message[]>([]);

  readonly people = computed(() => this.state()?.people ?? []);
  readonly brightness = computed(() => this.state()?.brightness ?? 128);
  readonly device = computed(() => this.state()?.device);
  readonly onCount = computed(() => this.people().filter((p) => p.on).length);
  readonly effect = computed(() => this.state()?.effect ?? { fx: 0, sx: 128, ix: 128, pal: 0 });
  /** Persone ordinate per posizione del LED sulla striscia */
  readonly byLed = computed(() => [...this.people()].sort((a, b) => a.led - b.led));

  constructor() {
    this.http.get<AppState>('/api/state').subscribe((s) => this.state.set(s));
    this.http.get<{ effects: NamedItem[]; palettes: NamedItem[] }>('/api/effects').subscribe((r) => {
      this.effects.set(r.effects);
      this.palettes.set(r.palettes);
    });
    this.http.get<Message[]>('/api/messages').subscribe((m) => this.messages.set(m));
    this.connectWs();
  }

  /** Lascia un messaggio sulla bacheca; tutti lo ricevono via WebSocket */
  sendMessage(author: string, text: string) {
    return this.http.post<Message>('/api/messages', { author, text });
  }

  toggle(id: number) {
    this.patchLocal(id, (p) => ({ ...p, on: !p.on }));
    this.http.post(`/api/people/${id}/toggle`, {}).subscribe();
  }

  update(id: number, patch: Partial<Pick<Person, 'name' | 'color' | 'on' | 'led' | 'dept'>>) {
    this.patchLocal(id, (p) => ({ ...p, ...patch }));
    this.http.patch(`/api/people/${id}`, patch).subscribe();
  }

  setAll(on: boolean, color?: string) {
    this.http.post('/api/all', { on, color }).subscribe();
  }

  setEffect(patch: Partial<Effect>) {
    this.state.update((s) => (s ? { ...s, effect: { ...s.effect, ...patch } } : s));
    this.http.put('/api/effect', patch).subscribe();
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
      if (msg.type === 'messages') this.messages.set(msg.data);
      if (msg.type === 'device') this.state.update((s) => (s ? { ...s, device: msg.data } : s));
    };
    ws.onclose = () => {
      this.wsConnected.set(false);
      setTimeout(() => this.connectWs(), 2000);
    };
  }
}
