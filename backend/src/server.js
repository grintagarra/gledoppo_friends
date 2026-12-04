import http from 'node:http';
import express from 'express';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { Store } from './store.js';
import { Auth } from './auth.js';
import { MessageStore } from './messages.js';
import { OfferteStore } from './offerte.js';
import { Wled } from './wled.js';
import { WledHttp } from './wled-http.js';

const store = new Store(config);
await store.load();
const messages = new MessageStore(config);
await messages.load();
const offerte = new OfferteStore(config);
await offerte.load();

const auth = new Auth(config, store);

const wled = config.wledHttp ? new WledHttp(config) : new Wled(config);
console.log(`[wled] collegamento ${config.wledHttp ? `HTTP diretto a ${config.wledHttp}` : `MQTT via ${config.mqttUrl}`}`);
wled.connect();

const app = express();
app.set('trust proxy', 'loopback, uniquelocal'); // IP vero del client dietro nginx (per il blocco dei tentativi)
app.use(express.json());

const snapshot = () => ({ ...store.get(), device: wled.status() });

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/state', (_req, res) => res.json(snapshot()));

// accesso con PIN personale: dal PIN si sa chi è e di che reparto
app.post('/api/login', (req, res) => res.json(auth.login(req.body?.pin, req.ip)));
app.get('/api/me', auth.required, (req, res) => res.json(req.user));

// Accendere/spegnere e colorare: chi ha un PIN, solo la propria luce (gli amministratori tutte).
// Nome, reparto, posizione, descrizione e avatar: solo amministratori (pannello luci).
const PUBLIC_FIELDS = ['on', 'color'];
const sameDept = (req, _res, next) =>
  next(auth.canEdit(req.user, Number(req.params.id)) ? undefined : Object.assign(new Error('Puoi comandare solo la tua luce'), { status: 403 }));

app.patch('/api/people/:id', (req, res, next) => {
  const patch = req.body ?? {};
  if (Object.keys(patch).every((k) => PUBLIC_FIELDS.includes(k))) return auth.required(req, res, (err) => (err ? next(err) : sameDept(req, res, next)));
  auth.admin(req, res, next);
}, (req, res) => {
  res.json(store.updatePerson(Number(req.params.id), req.body ?? {}));
});
app.post('/api/people/:id/toggle', auth.required, sameDept, (req, res) => {
  res.json(store.toggle(Number(req.params.id)));
});
// amministrazione dei PIN (pagina /admin): chi ce l'ha e nuovo PIN casuale (mostrato una volta sola)
app.get('/api/admin/pins', auth.admin, (_req, res) => res.json([...auth.withPin()]));
app.post('/api/admin/pins/:id', auth.admin, (req, res) => {
  const id = Number(req.params.id);
  const p = store.get().people.find((x) => x.id === id);
  if (!p) throw Object.assign(new Error(`Persona ${id} non trovata`), { status: 404 });
  if (p.dept === 'scorta') throw Object.assign(new Error('Le luci di scorta non hanno PIN'), { status: 400 });
  res.json({ id, name: p.name, pin: auth.setPin(id) });
});

app.post('/api/all', auth.admin, (req, res) => {
  store.setAll(req.body?.on, req.body?.color);
  res.json(snapshot());
});
app.put('/api/brightness', auth.admin, (req, res) => {
  store.setBrightness(req.body?.value);
  res.json(snapshot());
});

app.put('/api/effect', auth.admin, (req, res) => {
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
// scrivere sul trenino: serve il PIN, e l'autore è chi ha fatto l'accesso (il nome nel body viene ignorato)
app.delete('/api/messages', auth.admin, async (_req, res, next) => {
  try {
    res.json(await messages.clear());
  } catch (err) {
    next(err);
  }
});
app.post('/api/messages', auth.required, (req, res) => res.status(201).json(messages.add({ text: req.body?.text, author: req.user.name })));

// «Chi offre…?»: vincitori di ogni reparto (tabellone della home) ed estrazione fatta dal server
app.get('/api/offerte', (_req, res) => res.json(offerte.list()));
app.post('/api/offerte/:dept', auth.required, (req, res) => res.json(offerte.spin(req.params.dept, req.user, store.get().people)));
app.delete('/api/offerte/:dept?', auth.admin, (req, res) => res.json(offerte.reset(req.params.dept)));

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
  ws.send(JSON.stringify({ type: 'offerte', data: offerte.list() }));
});
messages.on('change', (list) => broadcast({ type: 'messages', data: list }));
offerte.on('change', (data) => broadcast({ type: 'offerte', data }));

store.on('change', (state) => {
  wled.publish(state);
  broadcast({ type: 'state', data: snapshot() });
});
wled.on('status', (device) => broadcast({ type: 'device', data: device }));

// all'avvio sincronizzo l'albero con lo stato salvato
wled.publish(store.get());

server.listen(config.port, () => console.log(`[http] backend su :${config.port}`));
