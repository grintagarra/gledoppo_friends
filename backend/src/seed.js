import fs from 'node:fs/promises';

// Primo avvio dopo un reset (volume dati vuoto): l'albero si prepara da solo, senza import né PIN a mano.
// - persone: da persone.json (la persona n va sul LED n, le luci rimanenti sono «Stelline» di scorta)
// - PIN:     da pin-persone.csv (nome;reparto;pin, lo stesso elenco leggibile di qr/), abbinati per nome
// Valgono solo se il file corrispondente nel volume non esiste ancora: i dati veri non vengono mai sovrascritti.

const STELLINA = {
  dept: 'scorta',
  desc: 'Luce di scorta: brilla per chi arriverà il prossimo Natale.',
  avatar: { kind: 'stella', acc: '' },
};

/** Legge un file di partenza; se manca restituisce null (il backend parte comunque). */
async function readSeed(file) {
  try {
    return await fs.readFile(file, 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    console.log(`[seed] ${file} non trovato: salto`);
    return null;
  }
}

export async function seedPeople(store, file) {
  const raw = await readSeed(file);
  if (raw === null) return;
  const persone = JSON.parse(raw);
  const byLed = [...store.get().people].sort((a, b) => a.led - b.led);
  if (persone.length > byLed.length) throw new Error(`${file}: ${persone.length} persone ma solo ${byLed.length} luci`);
  let extra = 0;
  for (const [led, light] of byLed.entries()) {
    store.updatePerson(light.id, persone[led] ?? { name: `Stellina ${++extra}`, ...STELLINA });
  }
  await store.save();
  console.log(`[seed] ${persone.length} persone + ${extra} stelline da ${file}`);
}

export async function seedPins(auth, store, file) {
  const raw = await readSeed(file);
  if (raw === null) return;
  const byName = new Map(store.get().people.map((p) => [p.name.toLowerCase(), p]));
  let ok = 0;
  for (const line of raw.split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const [name, , pin] = line.split(';').map((s) => s.trim());
    const person = byName.get(name.toLowerCase());
    if (!person) {
      console.warn(`[seed] PIN di «${name}»: nessuna persona con questo nome, salto`);
      continue;
    }
    try {
      auth.setPin(person.id, pin);
      ok++;
    } catch (err) {
      console.warn(`[seed] PIN di «${name}»: ${err.message}, salto`);
    }
  }
  console.log(`[seed] ${ok} PIN da ${file}`);
}
