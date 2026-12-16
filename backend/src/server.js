import http from 'node:http';
import express from 'express';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { Store } from './store.js';
import { Auth } from './auth.js';
import { seedPeople, seedPins } from './seed.js';
import path from 'node:path';
import { MessageStore, PHOTO_NAME } from './messages.js';
import { OfferteStore } from './offerte.js';
import { Wled } from './wled.js';
import { WledHttp } from './wled-http.js';

const store = new Store(config);
await store.load();
if (store.fresh) await seedPeople(store, config.seedPeople);
const messages = new MessageStore(config);
await messages.load();
const offerte = new OfferteStore(config);
await offerte.load();

const auth = new Auth(config, store);
if (auth.fresh) await seedPins(auth, store, config.seedPins);

const wled = config.wledHttp ? new WledHttp(config) : new Wled(config);
console.log(`[wled] collegamento ${config.wledHttp ? `HTTP diretto a ${config.wledHttp}` : `MQTT via ${config.mqttUrl}`}`);
wled.connect();

const app = express();
// IP vero del client dietro nginx (X-Forwarded-For impostato da nginx.conf), per il blocco dei PIN sbagliati.
// Ci si fida solo dei proxy su rete locale/docker: un client esterno non può falsificarlo.
app.set('trust proxy', 'loopback, uniquelocal');
// 1 MB: ci sta la foto di un messaggio (massimo 600 KB, mandata in base64)
app.use(express.json({ limit: '1mb' }));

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
// Express 5: gli errori delle funzioni async arrivano da soli alla gestione errori qui sotto
app.delete('/api/messages', auth.admin, async (_req, res) => res.json(await messages.clear()));
app.post('/api/messages', auth.required, (req, res) => res.status(201).json(messages.add({ text: req.body?.text, photo: req.body?.photo, author: req.user.name })));
// foto dei messaggi (la cartolina del vagone): il nome ha l'istante dentro, quindi non cambia mai e si può tenere in cache
app.get('/api/foto/:file', (req, res, next) => {
  if (!PHOTO_NAME.test(req.params.file)) return next(Object.assign(new Error('Foto non trovata'), { status: 404 }));
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.resolve(messages.photoDir, req.params.file), { maxAge: '30d', immutable: true }, (err) => err && next(Object.assign(new Error('Foto non trovata'), { status: 404 })));
});
// commenti (vagoncini agganciati dietro al messaggio) e reazioni (❤️ 😂 🎄 👎, una a testa): serve il PIN
app.post('/api/messages/:id/comments', auth.required, (req, res) => res.status(201).json(messages.comment(req.params.id, { text: req.body?.text, author: req.user.name })));
app.put('/api/messages/:id/reaction', auth.required, (req, res) => res.json(messages.react(req.params.id, req.user.id, req.body?.kind ?? null)));

// «Chi offre…?»: vincitori di ogni reparto (tabellone della home) ed estrazione fatta dal server
app.get('/api/offerte', (_req, res) => res.json(offerte.list()));
app.post('/api/offerte/:dept', auth.required, (req, res) => res.json(offerte.spin(req.params.dept, req.user, store.get().people)));
app.delete('/api/offerte{/:dept}', auth.admin, (req, res) => res.json(offerte.reset(req.params.dept)));

// gestione errori centralizzata
app.use((err, _req, res, _next) => {
  const status = err.status ?? err.statusCode ?? 500;
  if (status >= 500) console.error('[http]', err);
  // gli errori interni non mostrano dettagli al browser; quelli previsti (400/401/403/404/429) sì
  res.status(status).json({ error: status >= 500 ? 'Errore interno del server' : err.message });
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

// Chiusura ordinata (docker compose stop/restart manda SIGTERM): niente più richieste nuove,
// si salva lo stato in attesa e si esce subito invece di farsi uccidere dopo 10 secondi.
let closing = false;
async function shutdown(signal) {
  if (closing) return;
  closing = true;
  console.log(`[http] ${signal}: chiudo`);
  const force = setTimeout(() => process.exit(1), 5000);
  force.unref();
  try {
    wss.clients.forEach((c) => c.close(1001, 'riavvio'));
    await new Promise((r) => server.close(r));
    await store.flush();
    wled.close?.();
  } catch (err) {
    console.error('[http] errore in chiusura', err);
  }
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
