import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readJson, writeJson } from '../src/files.js';
import { Store } from '../src/store.js';

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'files-'));

test('salvataggio sicuro: file intero, nessun file temporaneo lasciato in giro', async () => {
  const dir = tmpDir();
  const f = path.join(dir, 'x.json');
  await writeJson(f, { a: 1 });
  await writeJson(f, { a: 2 });
  assert.deepEqual(await readJson(f, null), { a: 2 });
  assert.deepEqual(fs.readdirSync(dir), ['x.json']);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('tanti salvataggi insieme: nessun errore e vince l’ultimo', async () => {
  const dir = tmpDir();
  const f = path.join(dir, 'x.json');
  await Promise.all(Array.from({ length: 30 }, (_, i) => writeJson(f, { i })));
  assert.deepEqual(await readJson(f, null), { i: 29 });
  assert.deepEqual(fs.readdirSync(dir), ['x.json']);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('file assente = primo avvio; file rovinato = il backend non parte e NON lo sovrascrive', async () => {
  const dir = tmpDir();
  const dataFile = path.join(dir, 'state.json');
  const fresh = new Store({ dataFile, ledCount: 3 });
  await fresh.load();
  assert.equal(fresh.get().people.length, 3);

  fs.writeFileSync(dataFile, '{"people": [ {"name": "Victor"');          // scritto a metà
  const broken = new Store({ dataFile, ledCount: 3 });
  await assert.rejects(broken.load(), /rovinato/);
  assert.equal(fs.readFileSync(dataFile, 'utf8'), '{"people": [ {"name": "Victor"'); // intatto
  fs.rmSync(dir, { recursive: true, force: true });
});
