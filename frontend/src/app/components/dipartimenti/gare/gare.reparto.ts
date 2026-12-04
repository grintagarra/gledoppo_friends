import { Reparto } from '../reparto/reparto.model';

// Ufficio Gare · QR code → /gare
export const GARE: Reparto = {
  slug: 'gare',
  name: 'Gare',
  insegna: 'GARE',
  kicker: 'L’ufficio',
  title: 'Le regine delle scadenze',
  intro: 'Nessun bando le spaventa, nemmeno quello di Babbo Natale.',
  footnote: 'Nessuna offerta è stata consegnata in ritardo durante la realizzazione di questa pagina.',
  pass: 'Backstage pass · Gare',
  accessi: ['firma digitale', 'PEC certificata', 'portale appalti', 'protocollo d’oro', 'busta A, B e C', 'RUP onorario'],
  assenze: [
    'sta caricando la busta amministrativa',
    'in coda sul portale appalti',
    'sta rileggendo il disciplinare',
    'a caccia di una marca da bollo',
    'sta firmando digitalmente (di nuovo)',
    'aspetta un chiarimento dalla stazione appaltante',
  ],
  riavvio: {
    label: 'Spegni e riaccendi l’insegna',
    log: ['Seduta pubblica: apertura delle buste…', 'Verifica della documentazione amministrativa…', '✓ Aggiudicato! Tutte le luci sono di nuovo in gara.'],
  },
  offerta: {
    domanda: 'Chi offre l’aperitivo?',
    icona: 'aperitivo',
    battuta: 'Gara aggiudicata: l’aperitivo è a carico di {nome}. Nessun ribasso ammesso sullo spritz.',
    attesa: 'Bando aperto: l’aperitivo attende ancora un aggiudicatario.',
  },
  profili: {
    'Francesca B.': { classe: 'Fulmine delle Offerte', power: 'Carica tutto sul portale mentre gli altri cercano ancora la firma digitale', weakness: 'Il portale in manutenzione l’ultimo giorno' },
    'Martina C.': { classe: 'Custode delle Scadenze', power: 'Fa stare un mese di lavoro in una settimana, con il turbo delle renne', weakness: 'Le proroghe annunciate il 24 dicembre' },
    'Roberta': { classe: 'Ispettrice dei Documenti', power: 'Trova il timbro mancante a pagina 312', weakness: 'I PDF scansionati storti' },
    'Maria': { classe: 'Raccoglitrice di Requisiti', power: 'Ha l’allegato giusto prima ancora che lo chiedano', weakness: 'Il file «definitivo_v7_ultimo.pdf»' },
  },
  profiloBase: { classe: 'Eroe delle Gare', power: 'Trova il CIG anche al buio', weakness: 'Le firme digitali scadute' },
};
