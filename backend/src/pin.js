// PIN personali per aprire la pagina del proprio reparto (e, per ADMINS, il pannello luci).
//   docker compose exec backend node src/pin.js --tutti            → PIN casuale a chi non ce l'ha (luci di scorta escluse)
//   docker compose exec backend node src/pin.js --rigenera         → nuovo PIN casuale a TUTTI (i vecchi smettono di valere)
//   docker compose exec backend node src/pin.js "Victor"           → nuovo PIN casuale a Victor (quello vecchio smette di valere)
//   docker compose exec backend node src/pin.js "Victor" 1234      → PIN scelto
// Stampa nome;reparto;PIN (CSV). I PIN non sono salvati in chiaro: conservare l'elenco stampato.
// Vale subito, senza riavviare il backend.
import { config } from './config.js';
import { Store } from './store.js';
import { Auth } from './auth.js';

const store = new Store(config);
await store.load();
const auth = new Auth(config, store);
const people = store.get().people.filter((p) => p.dept !== 'scorta');
const [who, pin] = process.argv.slice(2);

if (!who) {
  console.log('Uso: node src/pin.js --tutti | --rigenera | "<nome>" [pin a 4 cifre]');
  process.exit(1);
}
let targets;
if (who === '--rigenera') {
  targets = people; // a tutti un PIN nuovo: i vecchi smettono di valere
} else if (who === '--tutti') {
  const has = auth.withPin();
  targets = people.filter((p) => !has.has(p.id));
} else {
  targets = people.filter((p) => p.name.toLowerCase() === who.toLowerCase());
  if (targets.length !== 1) {
    console.error(`Nessuna persona (o più di una) si chiama «${who}». Nomi: ${people.map((p) => p.name).join(', ')}`);
    process.exit(1);
  }
}
if (!targets.length) console.log('Tutti hanno già un PIN.');
else console.log('nome;reparto;pin');
for (const p of targets) console.log(`${p.name};${p.dept};${auth.setPin(p.id, pin)}`);
process.exit(0);
