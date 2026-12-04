import { Reparto } from '../reparto/reparto.model';

// Owner (direzione) · QR code → /owner
export const OWNER: Reparto = {
  slug: 'owner',
  name: 'Owner',
  insegna: 'OWNER',
  kicker: 'Il quartier generale',
  title: 'Chi accende la stella in cima',
  intro: 'Qui si decide la rotta della slitta.',
  footnote: 'Nessun budget è stato sforato durante la realizzazione di questa pagina.',
  pass: 'Backstage pass · Owner',
  accessi: ['tutte le chiavi', 'firma finale', 'sala riunioni', 'budget annuale', 'visione strategica', 'ultima parola'],
  assenze: [
    'in riunione (un’altra)',
    'al telefono con un cliente',
    'sta firmando contratti',
    'sta pianificando il prossimo anno',
    'in viaggio di lavoro',
    'sta approvando un preventivo',
  ],
  riavvio: {
    label: 'Spegni e riaccendi l’insegna',
    log: ['Consiglio di amministrazione convocato…', 'Votazione in corso: «riaccendiamo?»…', '✓ Approvato all’unanimità. Luci accese.'],
  },
  offerta: {
    domanda: 'Chi offre la cena?',
    icona: 'cena',
    battuta: '{nome} offre la cena: menù approvato dal CdA, dolce incluso, scontrino escluso.',
    attesa: 'La cena è all’ordine del giorno, ma la ruota non è ancora stata girata.',
  },
  profili: {
    'Lorenzo': { classe: 'Babbo Natale dell’Azienda', power: 'Trasforma una riunione infinita in una decisione in cinque minuti', weakness: 'Le riunioni che potevano essere una mail' },
    'Silvia': { classe: 'Guardiana del Budget', power: 'Ottiene lo sconto perfino sulle carote delle renne', weakness: 'Le spese «tanto è Natale»' },
  },
  profiloBase: { classe: 'Timoniere della Slitta', power: 'Vede la rotta anche nella tormenta', weakness: 'Le agende senza un buco libero' },
};
