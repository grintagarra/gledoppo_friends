import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AppState, Effect, Message, MessageComment, NamedItem, Offerta, Person, Reaction, WsMessage } from './models';

@Injectable({ providedIn: 'root' })
export class LightsService {
  private http = inject(HttpClient);

  readonly state = signal<AppState | null>(null);
  readonly wsConnected = signal(false);
  readonly effects = signal<NamedItem[]>([]);
  readonly palettes = signal<NamedItem[]>([]);
  readonly messages = signal<Message[]>([]);
  /** «Chi offre…?»: vincitori per reparto */
  readonly offerte = signal<Record<string, Offerta>>({});
  /** true dopo il primo caricamento dei vincitori (per non scambiarlo per un verdetto nuovo) */
  readonly offerteReady = signal(false);

  readonly people = computed(() => this.state()?.people ?? []);
  readonly brightness = computed(() => this.state()?.brightness ?? 128);
  readonly device = computed(() => this.state()?.device);
  /** Pannello web del Gledopto (WLED), come configurato nel backend (WLED_HTTP); null se si usa MQTT */
  readonly wledUrl = computed(() => {
    const d = this.device();
    return d?.mode === 'http' && /^https?:\/\//.test(d.target) ? d.target : null;
  });
  /** backend collegato e centralina raggiungibile */
  readonly wledOnline = computed(() => this.wsConnected() && !!this.device()?.device);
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
    this.http.get<Record<string, Offerta>>('/api/offerte').subscribe((o) => {
      this.offerte.set(o);
      this.offerteReady.set(true);
    });
    this.connectWs();
  }

  /** Lascia un messaggio sul trenino (serve il PIN: l'autore lo mette il backend); tutti lo ricevono via WebSocket */
  sendMessage(text: string, photo?: string | null) {
    return this.http.post<Message>('/api/messages', photo ? { text, photo } : { text });
  }

  /** Commenta un messaggio del trenino (serve il PIN): diventa un vagoncino agganciato dietro al messaggio */
  commentMessage(id: number, text: string) {
    return this.http.post<MessageComment>(`/api/messages/${id}/comments`, { text });
  }

  /** Mette, cambia o toglie (null) la propria reazione a un messaggio. Ottimistico: il WebSocket conferma. */
  react(id: number, personId: number, kind: Reaction | null) {
    this.messages.update((list) =>
      list.map((m) => {
        if (m.id !== id) return m;
        const reactions: Partial<Record<Reaction, number[]>> = {};
        for (const [k, ids] of Object.entries(m.reactions ?? {}) as [Reaction, number[]][]) reactions[k] = ids.filter((x) => x !== personId);
        if (kind) reactions[kind] = [...(reactions[kind] ?? []), personId];
        return { ...m, reactions };
      }),
    );
    this.http.put<Message>(`/api/messages/${id}/reaction`, { kind }).subscribe({
      // se non va (es. messaggio azzerato nel frattempo) si torna alla lista vera
      error: () => this.http.get<Message[]>('/api/messages').subscribe((m) => this.messages.set(m)),
    });
  }

  /** Gira la ruota «Chi offre…?» del reparto: l'estrazione la fa il server */
  spinOfferta(dept: string) {
    return this.http.post<Offerta>(`/api/offerte/${dept}`, {});
  }

  /** Azzera tutti i messaggi del trenino (solo amministratori) */
  clearMessages() {
    return this.http.delete<{ cleared: number }>('/api/messages');
  }

  /** Azzera i vincitori di un reparto o di tutti (solo amministratori) */
  resetOfferte(dept?: string) {
    return this.http.delete<Record<string, Offerta>>(`/api/offerte${dept ? '/' + dept : ''}`);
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
      if (msg.type === 'offerte') {
        this.offerte.set(msg.data);
        this.offerteReady.set(true);
      }
      if (msg.type === 'device') this.state.update((s) => (s ? { ...s, device: msg.data } : s));
    };
    ws.onclose = () => {
      this.wsConnected.set(false);
      setTimeout(() => this.connectWs(), 2000);
    };
  }
}
