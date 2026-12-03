import http from 'node:http';
import express from 'express';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { Store } from './store.js';
import { MessageStore } from './messages.js';
import { Wled } from './wled.js';
import { WledHttp } from './wled-http.js';

const store = new Store(config);
await store.load();
const messages = new MessageStore(config);
await messages.load();

const wled = config.wledHttp ? new WledHttp(config) : new Wled(config);
console.log(`[wled] collegamento ${config.wledHttp ? `HTTP diretto a ${config.wledHttp}` : `MQTT via ${config.mqttUrl}`}`);
wled.connect();

const app = express();
app.use(express.json());

const snapshot = () => ({ ...store.get(), device: wled.status() });

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/state', (_req, res) => res.json(snapshot()));

app.patch('/api/people/:id', (req, res) => {
  res.json(store.updatePerson(Number(req.params.id), req.body ?? {}));
});
app.post('/api/people/:id/toggle', (req, res) => {
  res.json(store.toggle(Number(req.params.id)));
});
app.post('/api/all', (req, res) => {
  store.setAll(req.body?.on, req.body?.color);
  res.json(snapshot());
});
app.put('/api/brightness', (req, res) => {
  store.setBrightness(req.body?.value);
  res.json(snapshot());
});

app.put('/api/effect', (req, res) => {
  store.setEffect(req.body ?? {});
  res.json(snapshot());
});
// nomi di effetti e palette disponibili sulla centralina (l'indice è l'id WLED)
app.get('/api/effects', async (_req, res) => {
  const { effects, palettes } = await wled.effectLists();
  const named = (list) =>
    list.map((name, id) => ({ id, name })).filter((e) => e.name && !e.name.startsWith('RSVD') && e.name !== '-');
  res.json({ effects: named(effects), palettes: named(palettes) });
});

// bacheca messaggi (template IPM)
app.get('/api/messages', (_req, res) => res.json(messages.list()));
app.post('/api/messages', (req, res) => res.status(201).json(messages.add(req.body ?? {})));

// gestione errori centralizzata
app.use((err, _req, res, _next) => {
  res.status(err.status ?? 500).json({ error: err.message });
});

const server = http.createServer(app);

// WebSocket: tutti i client vedono le modifiche in tempo reale
const wss = new WebSocketServer({ server, path: '/ws' });
const broadcast = (msg) => {
  const data = JSON.stringify(msg);
  wss.clients.forEach((c) => c.readyState === 1 && c.send(data));
};
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'state', data: snapshot() }));
  ws.send(JSON.stringify({ type: 'messages', data: messages.list() }));
});
messages.on('change', (list) => broadcast({ type: 'messages', data: list }));

store.on('change', (state) => {
  wled.publish(state);
  broadcast({ type: 'state', data: snapshot() });
});
wled.on('status', (device) => broadcast({ type: 'device', data: device }));

// all'avvio sincronizzo l'albero con lo stato salvato
wled.publish(store.get());

server.listen(config.port, () => console.log(`[http] backend su :${config.port}`));
