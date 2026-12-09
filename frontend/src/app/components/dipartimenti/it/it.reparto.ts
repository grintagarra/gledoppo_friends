import { Reparto } from '../reparto/reparto.model';

// Reparto IT · QR code → /it
export const IT: Reparto = {
  slug: 'it',
  name: 'IT',
  insegna: 'IT',
  kicker: 'Il reparto',
  title: 'Il team che tiene accese le luci',
  intro: 'Anche quelle vere.',
  footnote: 'Nessun supereroe è stato riavviato durante la realizzazione di questa pagina.',
  pass: 'Backstage pass · IT',
  accessi: ['root', 'sudo', 'admin del camino', 'superuser', 'god mode', 'read-write-execute'],
  assenze: [
    'probabilmente in riunione',
    'sta aggiornando i driver',
    'in pausa caffè (critica)',
    'sta leggendo la documentazione',
    'in call, microfono spento',
    'sta riavviando qualcosa',
  ],
  riavvio: {
    label: 'Spegni e riaccendi l’insegna',
    log: ['$ sudo shutdown -r now', 'aggiornamento 1 di 47… scherzo', '✓ riavvio completato. Il problema era il cavo.'],
  },
  offerta: {
    domanda: 'Chi offre gli gnocchi?',
    icona: 'gnocchi',
    battuta: 'Ticket «gnocchi» assegnato a {nome}: priorità altissima, chiusura prevista entro pranzo.',
    attesa: 'Ruota ferma: gli gnocchi sono ancora in coda di elaborazione.',
  },
  profili: {
    'Macwell': { classe: 'Ingegnere della Slitta IFC', power: 'Ogni sensore della slitta ha il suo GUID: nessuna renna si perde', weakness: 'Il file IFC da 2 GB aperto la notte di Natale' },
    'Giuseppe B.': { classe: 'Paladino di Java', power: 'Trasforma il caffè in Java, e il Java in regali', weakness: '«E se lo riscrivessimo in JavaScript?»' },
    'Victor': { classe: 'Architetto dei Flussi', power: 'Disegna un processo alla lavagna e il giorno dopo funziona davvero', weakness: 'I pennarelli della lavagna che non scrivono' },
    'Jessica': { classe: 'Tempesta Multi-thread', power: 'Un colpo di martello e anche la pagina più disordinata torna in ordine', weakness: '«Spostalo di un pixel, tanto non si vede»' },
    'Antonio': { classe: 'Stratega delle Priorità', power: 'Trasforma il caos in una to-do list ordinata', weakness: 'Le richieste «per ieri»' },
    'Harold': { classe: 'Guardiano dell’Igiene', power: 'Igienizza tutto il laboratorio in un giro di slitta', weakness: 'Le tastiere condivise' },
    'Giuseppe P.': { classe: 'Domatore di LLM', power: 'Fa dire «grazie» anche al chatbot più testardo', weakness: 'Le allucinazioni (dei modelli, si spera)' },
    'Alessandro G.': { classe: 'Bob Aggiustatutto', power: 'Aggiusta le cose solo guardandole (stampante esclusa)', weakness: 'La stampante. Sempre la stampante.' },
    'Claudia': { classe: 'Sentinella degli F-gas', power: 'Fiuta una perdita di refrigerante prima che la renna starnutisca', weakness: 'I condizionatori senza registro (e il GWP alle stelle)' },
    'Davide': { classe: 'Signore dei Server', power: 'Sente un disco che sta per rompersi da un altro piano', weakness: 'Il «riavvio veloce» del venerdì alle 18' },
  },
  profiloBase: { classe: 'Eroe dell’IT', power: 'Risolve problemi che gli altri non sapevano di avere', weakness: 'Le password scritte sui post-it' },
};
