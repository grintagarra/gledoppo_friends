import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWledPayload } from '../src/payload.js';
import { seedState } from '../src/store.js';

test('50 persone spente -> tutti i LED neri e on:false', () => {
  const p = buildWledPayload(seedState(50));
  assert.equal(p.on, false);
  assert.equal(p.seg.fx, 0);
  assert.equal(p.seg.i.length, 100);
  assert.equal(p.seg.i[1], '000000');
});

test('persona accesa -> il suo LED prende il suo colore', () => {
  const s = seedState(50);
  s.people[4].on = true;
  s.people[4].color = '#ff00aa';
  const p = buildWledPayload(s);
  assert.equal(p.on, true);
  assert.deepEqual(p.seg.i.slice(8, 10), [4, 'FF00AA']);
});

test('effetto attivo -> niente LED singoli, colori dalle persone accese', () => {
  const s = seedState(50);
  s.effect = { fx: 9, sx: 200, ix: 100, pal: 3 };
  s.people[0].on = true;
  s.people[0].color = '#112233';
  const p = buildWledPayload(s);
  assert.equal(p.seg.i, undefined);
  assert.equal(p.seg.fx, 9);
  assert.equal(p.seg.frz, false);
  assert.deepEqual(p.seg.col, ['112233', '8C1C2F', '2A7A56']);
});

test('ogni luce nasce assegnata agli owner', () => {
  assert.ok(seedState(50).people.every((p) => p.dept === 'owner'));
});
