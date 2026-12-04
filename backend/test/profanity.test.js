import { test } from 'node:test';
import assert from 'node:assert/strict';
import { censor, grinchify, hasProfanity } from '../src/profanity.js';

test('copre le parolacce con un # per lettera', () => {
  assert.equal(censor('tubale pezzo di merda'), 'tubale pezzo di #####');
  assert.equal(censor('che CAZZO dici'), 'che ##### dici');
  assert.equal(censor('stronzate!'), '#########!');
  assert.equal(censor('bastardi tutti'), '######## tutti');
});

test('riconosce lettere ripetute, numeri e simboli al posto delle lettere', () => {
  assert.equal(censor('merdaaaa'), '########');
  assert.equal(censor('m3rd@'), '#####');
  assert.equal(censor('c4zz0'), '#####');
  assert.equal(censor('Vaffanculo'), '##########');
});

test('copre le bestemmie anche scritte staccate', () => {
  assert.equal(censor('porco dio'), '##### ###');
  assert.equal(censor('porco-dio'), '#########');
  assert.equal(censor('diocane'), '#######');
});

test('lascia stare le parole normali', () => {
  for (const ok of ['Buon Natale a tutti!', 'un negroni per tutti', 'il calcolo del culmine', 'la culla',
    'che figata', 'Troiano e Cassandra', 'scacco matto', 'oggi mi mangio i gnocchi con i ragazzi', 'Dajeeeeeeeeeee']) {
    assert.equal(censor(ok), ok, ok);
    assert.equal(hasProfanity(ok), false, ok);
  }
});

test('emoji e accenti non spostano le posizioni', () => {
  assert.equal(censor('🎄 è una merda 🎅'), '🎄 è una ##### 🎅');
});

test('con una parolaccia tutto il messaggio diventa # e l\'autore è un Grinch', () => {
  assert.deepEqual(grinchify('tubale pezzo di merda'), { text: '###### ##### ## #####', grinch: true });
  assert.deepEqual(grinchify('Buon Natale 🎄'), { text: 'Buon Natale 🎄', grinch: false });
  assert.deepEqual(grinchify('auguri 🎅 c4zz0'), { text: '###### # #####', grinch: true });
});
