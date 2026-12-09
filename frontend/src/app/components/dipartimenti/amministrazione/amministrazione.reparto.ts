import { Reparto } from '../reparto/reparto.model';

// Amministrazione · QR code → /amministrazione
export const AMMINISTRAZIONE: Reparto = {
  slug: 'amministrazione',
  name: 'Amministrazione',
  insegna: 'AMM',
  kicker: 'L’amministrazione',
  title: 'I custodi dei conti del Polo Nord',
  intro: 'Ogni regalo ha la sua fattura, ogni renna la sua nota spese.',
  footnote: 'Nessuno scontrino è andato perso durante la realizzazione di questa pagina.',
  pass: 'Backstage pass · Amministrazione',
  accessi: ['firma in calce', 'cassa centrale', 'registro IVA', 'timbro e protocollo', 'conto del Polo Nord', 'visto contabile'],
  assenze: [
    'sta quadrando il bilancio',
    'in fila in banca',
    'sta registrando le fatture di dicembre',
    'a caccia di uno scontrino',
    'sta compilando un F24',
    'in riunione col commercialista',
  ],
  riavvio: {
    label: 'Spegni e riaccendi l’insegna',
    log: ['Chiusura di cassa in corso…', 'Riconciliazione bancaria: manca 1 centesimo…', '✓ Trovato il centesimo. Conti in ordine, luci accese.'],
  },
  offerta: {
    domanda: 'Chi offre la colazione?',
    icona: 'colazione',
    battuta: 'Cornetti e cappuccini offerti da {nome}: la nota spese è già stata respinta con affetto.',
    attesa: 'La colazione è in attesa di autorizzazione: la ruota non ha ancora girato.',
  },
  profili: {
    'Francesca S.': { classe: 'COO del Polo Nord', power: 'Vede tutto: si accorge che manca un fiocco prima che la slitta parta', weakness: '«Tanto è una cosa veloce» detto alle 17:59' },
    'Maurizio': { classe: 'Guardiano dell’IT e della Posta', power: 'Sa a memoria la password del Wi-Fi del Polo Nord (e chi l’ha cambiata)', weakness: 'I fogli Excel con le formule rotte' },
  },
  profiloBase: { classe: 'Eroe dei Conti', power: 'Fa quadrare anche il bilancio delle renne', weakness: 'Le note spese senza scontrino' },
};
