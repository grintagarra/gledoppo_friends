import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MessageStore } from '../src/messages.js';

// file in una cartella temporanea: i messaggi veri non si toccano
test('azzerare i messaggi svuota la bacheca, avvisa e tiene una copia', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'msg-'));
  const m = new MessageStore({ dataFile: path.join(dir, 'state.json') });
  await m.load();
  m.add({ author: 'Antonio', text: 'Buon Natale!' });
  m.add({ author: 'Harold', text: 'Auguri a tutti' });
  let last;
  m.on('change', (list) => (last = list));
  assert.deepEqual(await m.clear(), { cleared: 2 });
  assert.deepEqual(m.list(), []);
  assert.deepEqual(last, []);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'messages.json.bak'), 'utf8')).length, 2);
  const again = new MessageStore({ dataFile: path.join(dir, 'state.json') });
  await again.load();
  assert.deepEqual(again.list(), []);
  // si riparte a scrivere senza problemi
  assert.equal(again.add({ author: 'Roberta', text: 'Ciao' }).author, 'Roberta');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('una parolaccia resta un Grinch anche dopo salvataggio/ricarica (list non la ri-grinchifica via)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'msg-'));
  const m = new MessageStore({ dataFile: path.join(dir, 'state.json') });
  await m.load();
  const added = m.add({ author: 'Tubale', text: 'sei uno stronzo' });
  assert.equal(added.grinch, true);
  assert.match(added.text, /^#+ #+ #+$/); // già coperto di #
  // la lista (quella che vede il trenino) deve mantenere grinch:true
  assert.equal(m.list()[0].grinch, true);
  // anche dopo ricarica da disco (il save in add() è asincrono: lo forzo prima di rileggere)
  await m.save();
  const again = new MessageStore({ dataFile: path.join(dir, 'state.json') });
  await again.load();
  const shown = again.list()[0];
  assert.equal(shown.grinch, true);
  assert.match(shown.text, /^#+ #+ #+$/);
  // un messaggio vecchio salvato in chiaro (senza flag) viene coperto qui in list()
  again.messages.push({ id: 99, author: 'X', text: 'che cazzo', at: new Date().toISOString() });
  const legacy = again.list().find((x) => x.id === 99);
  assert.equal(legacy.grinch, true);
  assert.match(legacy.text, /^#+ #+$/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('commenti e reazioni: un vagoncino per commento, una reazione a testa', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'msg-'));
  const m = new MessageStore({ dataFile: path.join(dir, 'state.json') });
  await m.load();
  const msg = m.add({ author: 'Antonio', text: 'Stasera aperitivo' });
  assert.deepEqual(m.list()[0].comments, []);
  assert.deepEqual(m.list()[0].reactions, { cuore: [], ridere: [], auguri: [], giu: [] });

  const c1 = m.comment(msg.id, { author: 'Roberta', text: '  Ci sto!  ' });
  const c2 = m.comment(msg.id, { author: 'Harold', text: 'che cazzo dici' });
  assert.equal(c1.text, 'Ci sto!');
  assert.equal(c2.id, c1.id + 1);
  assert.equal(c2.grinch, true);
  assert.match(c2.text, /^#+ #+ #+$/);
  assert.throws(() => m.comment(msg.id, { author: 'X', text: '   ' }), { status: 400 });
  assert.throws(() => m.comment(999, { author: 'X', text: 'ciao' }), { status: 404 });

  m.react(msg.id, 1, 'cuore');
  m.react(msg.id, 2, 'cuore');
  m.react(msg.id, 2, 'auguri');   // cambia idea: resta una sola reazione
  assert.deepEqual(m.list()[0].reactions, { cuore: [1], ridere: [], auguri: [2], giu: [] });
  m.react(msg.id, 3, 'giu');
  assert.deepEqual(m.list()[0].reactions.giu, [3]);
  m.react(msg.id, 1, null);       // la toglie
  assert.deepEqual(m.list()[0].reactions.cuore, []);
  assert.throws(() => m.react(msg.id, 1, 'pollice'), { status: 400 });

  await m.save();
  const again = new MessageStore({ dataFile: path.join(dir, 'state.json') });
  await again.load();
  assert.equal(again.list()[0].comments.length, 2);
  assert.deepEqual(again.list()[0].reactions.auguri, [2]);
  // un nuovo messaggio non riusa l'id e parte senza commenti
  assert.deepEqual(again.add({ author: 'Y', text: 'ciao' }).comments, []);
  fs.rmSync(dir, { recursive: true, force: true });
});

// PNG 1×1 vero (firma corretta) per le prove della foto
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

test('foto del messaggio: si salva nella cartella foto; file finti o enormi rifiutati', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'msg-'));
  const m = new MessageStore({ dataFile: path.join(dir, 'state.json') });
  await m.load();
  const msg = m.add({ author: 'Antonio', text: 'Guardate che neve!', photo: PNG });
  assert.match(msg.photo, /^\/api\/foto\/1-\d+\.png$/);
  const file = path.join(dir, 'foto', msg.photo.split('/').pop());
  assert.equal(fs.readFileSync(file).subarray(1, 4).toString(), 'PNG');
  // senza foto: niente campo
  assert.equal(m.add({ author: 'Antonio', text: 'ciao' }).photo, undefined);
  // un testo spacciato per PNG, un tipo non ammesso, una foto troppo grande: 400 e nessun messaggio in più
  const n = m.list().length;
  assert.throws(() => m.add({ author: 'X', text: 'a', photo: 'data:image/png;base64,' + Buffer.from('<script>alert(1)</script>').toString('base64') }), { status: 400 });
  assert.throws(() => m.add({ author: 'X', text: 'a', photo: 'data:image/svg+xml;base64,PHN2Zz4=' }), { status: 400 });
  assert.throws(() => m.add({ author: 'X', text: 'a', photo: 'data:image/jpeg;base64,' + Buffer.alloc(700 * 1024, 0xff).toString('base64') }), { status: 400 });
  assert.equal(m.list().length, n);
  fs.rmSync(dir, { recursive: true, force: true });
});
