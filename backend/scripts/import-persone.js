// Carica l'elenco delle persone nel backend in esecuzione.
// Uso: node scripts/import-persone.js [url-backend]   (default http://localhost:3000)
//
// La persona n dell'elenco va sul LED n; le luci rimanenti diventano "Stelline", luci di scorta senza reparto.
import fs from 'node:fs/promises';

const api = (process.argv[2] ?? 'http://localhost:3000').replace(/\/+$/, '');
const persone = JSON.parse(await fs.readFile(new URL('./persone.json', import.meta.url), 'utf8'));

const state = await (await fetch(`${api}/api/state`)).json();
const byLed = [...state.people].sort((a, b) => a.led - b.led);
if (persone.length > byLed.length) throw new Error(`${persone.length} persone ma solo ${byLed.length} luci`);

async function patch(id, body) {
  const res = await fetch(`${api}/api/people/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`luce ${id}: ${(await res.json()).error}`);
}

let extra = 0;
for (const [led, light] of byLed.entries()) {
  const p = persone[led] ?? {
    name: `Stellina ${++extra}`,
    dept: 'scorta',
    desc: 'Luce di scorta: brilla per chi arriverà il prossimo Natale.',
    avatar: { kind: 'stella', acc: '' },
  };
  await patch(light.id, p);
  console.log(`LED ${String(led).padStart(2)} → ${p.name.padEnd(14)} /${p.dept}`);
}
console.log(`\n${persone.length} persone + ${extra} stelline caricate.`);
