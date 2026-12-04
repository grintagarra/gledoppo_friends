// Avatar «donna» per le donne e «uomo» per gli uomini (in base al nome), tenendo l'accessorio di ognuno,
// più i tratti di chi li ha diversi (TRATTI: carnagione mulatta, capelli biondi, occhi verdi…).
// Modifica il file di stato: va eseguito a backend FERMO (altrimenti il server lo riscrive):
//   docker compose stop backend
//   docker compose run --rm --no-deps backend node scripts/avatar-genere.js
//   docker compose start backend
// Prima fa una copia: <state>.bak-avatar. Le luci di scorta (Stelline) restano stelle.
import fs from 'node:fs';

/** nomi femminili delle persone di IPM (il resto è «uomo»; Andrea in italiano è maschile) */
export const DONNE = ['Jessica', 'Claudia', 'Martina', 'Irene', 'Giulia', 'Emanuela', 'Francesca', 'Roberta', 'Maria', 'Silvia'];

/** tratti per persona (nome esatto): carnagione, capelli, occhi */
export const TRATTI = {
  Victor: { skin: 'mulatta' },
  Macwell: { skin: 'mulatta' },
  Harold: { skin: 'mulatta' },
  Antonio: { beard: true },
  Irene: { eyes: 'verdi' },
  Silvia: { hair: 'biondi' },
  'Francesca S.': { hair: 'biondi' },
  'Francesca B.': { hair: 'biondi' },
  Albert: { hair: 'biondi' },
  Lorenzo: { hair: 'biondi' },
};

/** accessorio per persona (sostituisce quello di prima); le cuffie non le ha più nessuno */
export const ACCESSORI = { Davide: 'occhiali', Emanuela: 'occhiali' };
const accOf = (p) => ACCESSORI[p.name] ?? (p.avatar?.acc === 'cuffie' ? '' : p.avatar?.acc ?? '');

export const genere = (name) => (DONNE.includes(String(name).split(' ')[0]) ? 'donna' : 'uomo');

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2] ?? process.env.DATA_FILE ?? '/app/data/state.json';
  const raw = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(`${file}.bak-avatar`, raw);
  const state = JSON.parse(raw);
  for (const p of state.people) {
    if (!p.dept || p.dept === 'scorta') continue;
    const kind = genere(p.name);
    p.avatar = { kind, acc: accOf(p), ...TRATTI[p.name] };
    console.log(`${kind === 'donna' ? '👩' : '👨'} ${p.name}${TRATTI[p.name] ? ' ' + JSON.stringify(TRATTI[p.name]) : ''}`);
  }
  fs.writeFileSync(file, JSON.stringify(state, null, 2));
  console.log(`\nfatto (copia di prima: ${file}.bak-avatar)`);
}
