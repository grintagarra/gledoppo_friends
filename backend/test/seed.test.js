import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../src/store.js';
import { Auth } from '../src/auth.js';
import { seedPeople, seedPins } from '../src/seed.js';

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'seed-'));

test('volume vuoto: persone da persone.json (le altre luci sono stelline) e PIN dal CSV per nome', async () => {
  const dir = tmpDir();
  const peopleFile = path.join(dir, 'persone.json');
  const pinFile = path.join(dir, 'pin-persone.csv');
  fs.writeFileSync(peopleFile, JSON.stringify([
    { name: 'Victor', dept: 'it' },
    { name: 'Roberta', dept: 'gare' },
  ]));
  fs.writeFileSync(pinFile, 'nome;reparto;pin\nVictor;it;1111\r\nROBERTA;gare;2222\nNessuno;it;3333\nRoberta;gare;12\n\n');

  const store = new Store({ dataFile: path.join(dir, 'state.json'), ledCount: 4 });
  await store.load();
  assert.equal(store.fresh, true);
  await seedPeople(store, peopleFile);
  assert.deepEqual(store.get().people.map((p) => p.name), ['Victor', 'Roberta', 'Stellina 1', 'Stellina 2']);
  assert.equal(store.get().people[3].dept, 'scorta');

  const auth = new Auth({ dataFile: path.join(dir, 'state.json') }, store);
  assert.equal(auth.fresh, true);
  await seedPins(auth, store, pinFile); // «Nessuno» e il PIN a 2 cifre vengono saltati, non bloccano l'avvio
  assert.equal(auth.login('1111', 'ip').name, 'Victor');
  assert.equal(auth.login('2222', 'ip').name, 'Roberta'); // nome abbinato senza maiuscole/minuscole

  // riavvio: i file ci sono già, niente da caricare (i dati veri non si sovrascrivono)
  const again = new Store({ dataFile: path.join(dir, 'state.json'), ledCount: 4 });
  await again.load();
  assert.equal(again.fresh, undefined);
  assert.equal(new Auth({ dataFile: path.join(dir, 'state.json') }, again).fresh, false);
});

test('file di partenza mancanti: il backend parte lo stesso', async () => {
  const dir = tmpDir();
  const store = new Store({ dataFile: path.join(dir, 'state.json'), ledCount: 2 });
  await store.load();
  await seedPeople(store, path.join(dir, 'manca.json'));
  await seedPins(new Auth({ dataFile: path.join(dir, 'state.json') }, store), store, path.join(dir, 'manca.csv'));
  assert.equal(store.get().people[0].name, 'Persona 1');
});
