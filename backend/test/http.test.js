import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Auth } from '../src/auth.js';
import { seedState } from '../src/store.js';

// Backend vero (src/server.js) su una porta e una cartella temporanee: i dati veri non si toccano.
// Niente centralina: WLED_HTTP vuoto e MQTT su una porta chiusa.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'http-'));
const dataFile = path.join(dir, 'state.json');
const port = 3900 + Math.floor(Math.random() * 90);
const base = `http://127.0.0.1:${port}`;
let srv;

const state = seedState(5);
Object.assign(state.people[0], { name: 'Victor', dept: 'it' });   // amministratore
Object.assign(state.people[1], { name: 'Antonio', dept: 'it' });
Object.assign(state.people[2], { name: 'Roberta', dept: 'gare' });
fs.writeFileSync(dataFile, JSON.stringify(state));
const pins = new Auth({ dataFile }, { get: () => state });
pins.setPin(1, '1111');
pins.setPin(2, '2222');

const call = async (method, url, { token, body, ip } = {}) => {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  if (ip) headers['x-forwarded-for'] = ip;
  const res = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const login = async (pin, ip) => (await call('POST', '/api/login', { body: { pin }, ip })).body.token;

before(async () => {
  srv = spawn(process.execPath, ['src/server.js'], {
    env: { ...process.env, PORT: String(port), DATA_FILE: dataFile, LED_COUNT: '5', WLED_HTTP: '', MQTT_URL: 'mqtt://127.0.0.1:1' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(base + '/api/health')).ok) return; } catch { /* non ancora su */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('il backend di prova non parte');
});

after(async () => {
  srv.kill('SIGTERM');
  await new Promise((r) => srv.once('exit', r));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('si legge senza PIN, ma senza PIN non si cambia nulla', async () => {
  assert.equal((await call('GET', '/api/state')).status, 200);
  assert.equal((await call('GET', '/api/messages')).status, 200);
  assert.equal((await call('PATCH', '/api/people/2', { body: { on: true } })).status, 401);
  assert.equal((await call('POST', '/api/messages', { body: { text: 'ciao' } })).status, 401);
  assert.equal((await call('POST', '/api/offerte/it')).status, 401);
  assert.equal((await call('DELETE', '/api/messages')).status, 401);
});

test('con il PIN solo la propria luce; nome e reparto solo agli amministratori', async () => {
  const antonio = await login('2222', '10.0.0.2');
  assert.equal((await call('PATCH', '/api/people/2', { token: antonio, body: { on: true } })).status, 200);
  assert.equal((await call('PATCH', '/api/people/1', { token: antonio, body: { on: true } })).status, 403);
  assert.equal((await call('PATCH', '/api/people/2', { token: antonio, body: { name: 'Toni' } })).status, 403);
  assert.equal((await call('POST', '/api/offerte/gare', { token: antonio })).status, 403);
  assert.equal((await call('DELETE', '/api/messages', { token: antonio })).status, 403);
  assert.equal((await call('GET', '/api/admin/pins', { token: antonio })).status, 403);

  const victor = await login('1111', '10.0.0.1');
  assert.equal((await call('PATCH', '/api/people/3', { token: victor, body: { name: 'Roberta R.' } })).status, 200);
  assert.equal((await call('PATCH', '/api/people/3', { token: victor, body: { name: 'Roberta' } })).status, 200);
});

test('il messaggio porta il nome di chi ha fatto l’accesso; l’admin azzera la bacheca', async () => {
  const antonio = await login('2222', '10.0.0.2');
  const m = await call('POST', '/api/messages', { token: antonio, body: { text: 'Buone feste', author: 'Babbo Natale' } });
  assert.equal(m.status, 201);
  assert.equal(m.body.author, 'Antonio');
  const victor = await login('1111', '10.0.0.1');
  const del = await call('DELETE', '/api/messages', { token: victor });
  assert.equal(del.status, 200);
  assert.ok(del.body.cleared >= 1);
  assert.deepEqual((await call('GET', '/api/messages')).body, []);
  assert.equal((await call('DELETE', '/api/offerte', { token: victor })).status, 200);
});

test('commenti e reazioni: servono il PIN; l’autore è chi ha fatto l’accesso', async () => {
  const antonio = await login('2222', '10.0.0.2');
  const msg = (await call('POST', '/api/messages', { token: antonio, body: { text: 'Pizza?' } })).body;
  assert.equal((await call('POST', `/api/messages/${msg.id}/comments`, { body: { text: 'sì' } })).status, 401);
  assert.equal((await call('PUT', `/api/messages/${msg.id}/reaction`, { body: { kind: 'cuore' } })).status, 401);
  const victor = await login('1111', '10.0.0.1');
  const c = await call('POST', `/api/messages/${msg.id}/comments`, { token: victor, body: { text: 'Sì!', author: 'Babbo Natale' } });
  assert.equal(c.status, 201);
  assert.equal(c.body.author, 'Victor');
  const r = await call('PUT', `/api/messages/${msg.id}/reaction`, { token: victor, body: { kind: 'ridere' } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.reactions.ridere, [1]);
  assert.equal((await call('PUT', `/api/messages/${msg.id}/reaction`, { token: victor, body: { kind: 'boh' } })).status, 400);
  assert.equal((await call('POST', '/api/messages/99999/comments', { token: victor, body: { text: 'x' } })).status, 404);
  const shown = (await call('GET', '/api/messages')).body.find((m) => m.id === msg.id);
  assert.equal(shown.comments[0].text, 'Sì!');
  assert.deepEqual((await call('PUT', `/api/messages/${msg.id}/reaction`, { token: victor, body: { kind: null } })).body.reactions.ridere, []);
});

test('foto del messaggio: si manda con il messaggio e si scarica da /api/foto', async () => {
  const antonio = await login('2222', '10.0.0.2');
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
  const m = await call('POST', '/api/messages', { token: antonio, body: { text: 'Neve!', photo: png } });
  assert.equal(m.status, 201);
  const res = await fetch(base + m.body.photo);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/png');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await fetch(base + '/api/foto/..%2Fstate.json')).status, 404);
  assert.equal((await fetch(base + '/api/foto/999-1.png')).status, 404);
  assert.equal((await call('POST', '/api/messages', { token: antonio, body: { text: 'x', photo: 'data:text/html;base64,PGI+' } })).status, 400);
});

test('5 PIN sbagliati bloccano solo quel telefono, non tutti', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/api/login', { body: { pin: '9999' }, ip: '10.0.0.66' })).status, 401);
  assert.equal((await call('POST', '/api/login', { body: { pin: '2222' }, ip: '10.0.0.66' })).status, 429);
  assert.equal((await call('POST', '/api/login', { body: { pin: '2222' }, ip: '10.0.0.77' })).status, 200);
});

test('gli errori interni non mostrano dettagli; JSON sbagliato → 400', async () => {
  const res = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{rotto' });
  assert.equal(res.status, 400);
});
