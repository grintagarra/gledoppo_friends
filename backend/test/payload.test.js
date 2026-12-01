import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWledPayload } from '../src/payload.js';
import { seedState } from '../src/store.js';

test('35 persone spente -> tutti i LED neri e on:false', () => {
  const p = buildWledPayload(seedState(35));
  assert.equal(p.on, false);
  assert.equal(p.seg.i.length, 70);
  assert.equal(p.seg.i[1], '000000');
});

test('persona accesa -> il suo LED prende il suo colore', () => {
  const s = seedState(35);
  s.people[4].on = true;
  s.people[4].color = '#ff00aa';
  const p = buildWledPayload(s);
  assert.equal(p.on, true);
  assert.deepEqual(p.seg.i.slice(8, 10), [4, 'FF00AA']);
});
