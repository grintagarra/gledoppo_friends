import { Reparto } from '../reparto/reparto.model';

// Marketing e Qualità · QR code → /mkt-qa
export const MKT_QA: Reparto = {
  slug: 'mkt-qa',
  name: 'MKT-QA',
  insegna: 'MKT',
  kicker: 'Marketing & Qualità',
  title: 'Fantasia certificata ISO 9001',
  intro: 'Qui le campagne nascono creative ed escono conformi.',
  footnote: 'Nessuna non conformità è stata aperta durante la realizzazione di questa pagina.',
  pass: 'Backstage pass · MKT-QA',
  accessi: ['brand guardian', 'ISO 9001', 'firma del verbale', 'account social', 'palette ufficiale', 'auditor di Natale'],
  assenze: [
    'sta preparando un audit',
    'in call con l’agenzia',
    'sta scegliendo il font giusto',
    'sta aggiornando le procedure',
    'sta programmando i post di Natale',
    'in colloquio con una renna candidata',
  ],
  riavvio: {
    label: 'Spegni e riaccendi l’insegna',
    log: ['Audit interno in corso…', 'Rilevata 1 non conformità: lampadina spenta…', '✓ Azione correttiva completata. Insegna conforme.'],
  },
  offerta: {
    domanda: 'Chi offre il caffè?',
    icona: 'caffe',
    battuta: 'Caffè per tutti offerto da {nome}: cremoso, conforme e ben posizionato sul mercato.',
    attesa: 'Nessun caffè in vista: la campagna non è ancora partita.',
  },
  profili: {
    'Martina A.': { classe: 'Paladina della Qualità', power: 'Trova la non conformità anche nel pacco meglio incartato', weakness: 'I moduli compilati a matita' },
    'Irene': { classe: 'Creativa delle Campagne', power: 'Scova il talento giusto anche tra i pupazzi di neve', weakness: 'Il logo allungato a mano' },
  },
  profiloBase: { classe: 'Eroe del Brand', power: 'Trasforma una scadenza in una campagna', weakness: 'Il Comic Sans' },
};
