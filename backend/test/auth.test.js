import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Auth } from '../src/auth.js';

const people = [
  { id: 1, name: 'Victor', dept: 'it' },
  { id: 2, name: 'Antonio', dept: 'it' },
  { id: 3, name: 'Roberta', dept: 'gare' },
];
const tmp = () => new Auth({ dataFile: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'auth-')), 'state.json') }, { get: () => ({ people }) });

test('il PIN dice chi è e di che reparto; gli ADMINS sono amministratori', () => {
  const a = tmp();
  a.setPin(2, '222222');
  a.setPin(1, '111111');
  const s = a.login('222222', 'ip');
  assert.deepEqual([s.name, s.dept, s.admin], ['Antonio', 'it', false]);
  assert.equal(a.verify(s.token).name, 'Antonio');
  assert.equal(a.login('111111', 'ip').admin, true);
});

test('solo la propria luce; gli amministratori tutte', () => {
  const a = tmp();
  const antonio = a.user(2), victor = a.user(1);
  assert.equal(a.canEdit(antonio, 2), true);
  assert.equal(a.canEdit(antonio, 1), false); // stesso reparto, ma non è la sua
  assert.equal(a.canEdit(antonio, 3), false);
  assert.equal(a.canEdit(victor, 3), true);
});

test('PIN unici; PIN sbagliato o token alterato rifiutati; cambiando PIN le sessioni vecchie decadono', () => {
  const a = tmp();
  a.setPin(1, '123456');
  assert.throws(() => a.setPin(2, '123456'), /già usato/);
  assert.throws(() => a.setPin(2, '12'), /6 cifre/);
  assert.throws(() => a.login('654321', 'x'), { status: 401 });
  const { token } = a.login('123456', 'y');
  assert.equal(a.verify(token.slice(0, -2) + 'xx'), null);
  a.setPin(1, '999999');
  assert.equal(a.verify(token), null);
  assert.throws(() => a.login('123456', 'y'), { status: 401 });
});

test('PIN casuali tutti diversi', () => {
  const a = tmp();
  const pins = people.map((p) => a.setPin(p.id));
  assert.equal(new Set(pins).size, pins.length);
  pins.forEach((pin) => assert.match(pin, /^\d{6}$/));
});

test('5 PIN sbagliati -> blocco temporaneo per quell’indirizzo', () => {
  const a = tmp();
  a.setPin(3, '333333');
  for (let i = 0; i < 5; i++) assert.throws(() => a.login('000000', 'ip'), { status: 401 });
  assert.throws(() => a.login('333333', 'ip'), { status: 429 });
  assert.equal(a.login('333333', 'altro').name, 'Roberta');
});
