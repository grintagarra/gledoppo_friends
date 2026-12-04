import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OfferteStore } from '../src/offerte.js';

const people = [
  { id: 1, name: 'Antonio', dept: 'it' },
  { id: 2, name: 'Harold', dept: 'it' },
  { id: 3, name: 'Roberta', dept: 'gare' },
  { id: 4, name: 'Stellina 1', dept: 'scorta' },
];
const tmp = () => new OfferteStore({ dataFile: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'off-')), 'state.json') });
const antonio = { id: 1, name: 'Antonio', dept: 'it', admin: false };
const victor = { id: 9, name: 'Victor', dept: 'it', admin: true };

test('il vincitore è sempre del reparto e i giri si contano', () => {
  const o = tmp();
  for (let i = 1; i <= 20; i++) {
    const w = o.spin('it', antonio, people);
    assert.ok(['Antonio', 'Harold'].includes(w.name));
    assert.equal(w.giri, i);
    assert.equal(w.by, 'Antonio');
  }
});

test('solo il proprio reparto (admin: tutti); niente luci di scorta', () => {
  const o = tmp();
  assert.throws(() => o.spin('gare', antonio, people), { status: 403 });
  assert.equal(o.spin('gare', victor, people).name, 'Roberta');
  assert.throws(() => o.spin('scorta', victor, people), { status: 400 });
  o.reset('gare');
  assert.equal(o.list().gare, undefined);
});
