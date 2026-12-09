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
