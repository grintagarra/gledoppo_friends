import { Reparto } from '../reparto/reparto.model';

// Area Tecnica · QR code → /area-tecnica
export const AREA_TECNICA: Reparto = {
  slug: 'area-tecnica',
  name: 'Area Tecnica',
  insegna: 'BIM',
  kicker: 'L’area tecnica',
  title: 'Il modello è più bello del vero',
  intro: 'Qui ogni camino ha il suo codice IFC e ogni pallina la sua famiglia parametrica.',
  footnote: 'Nessuna interferenza è stata rilevata durante la realizzazione di questa pagina.',
  pass: 'Backstage pass · Area Tecnica',
  accessi: ['LOD 400', 'modello federato', 'famiglie parametriche', 'coordinatore BIM', 'livello Polo Nord', 'export IFC'],
  assenze: [
    'sta sincronizzando con il centrale',
    'in clash detection',
    'sta aspettando che Revit si apra',
    'sta esportando in IFC',
    'sta allineando le griglie',
    'sta caricando le famiglie',
  ],
  riavvio: {
    label: 'Spegni e riaccendi l’insegna',
    log: ['Sincronizzazione con il modello centrale…', 'Rilevate 3 interferenze tra renne e comignoli…', '✓ Interferenze risolte. Modello federato e luci accese.'],
  },
  offerta: {
    domanda: 'Chi offre il panettone?',
    icona: 'panettone',
    battuta: '{nome} porta il panettone: canditi a norma, uvetta da capitolato, collaudo all’ora del caffè.',
    attesa: 'Il panettone è ancora in fase di progettazione: nessuno ha girato la ruota.',
  },
  profili: {
    'Alessandro D.': { classe: 'Modellatore del Laboratorio', power: 'Cammina dentro il laboratorio degli elfi senza aprire la porta: in 3D', weakness: 'I modelli senza coordinate condivise' },
    'Daniele B.': { classe: 'Ingegnere del Pan di Zenzero', power: 'I suoi tetti reggono l’atterraggio di nove renne insieme', weakness: 'Le travi di torrone sottodimensionate' },
    'Saverio': { classe: 'Ispettore della Slitta', power: 'Vede le crepe della slitta prima ancora che si formino', weakness: 'Il visore scarico alla vigilia' },
    'Giulia': { classe: 'Regina della Clash Detection', power: 'Sente due tubi che si toccano a tre piani di distanza', weakness: 'Le interferenze «tanto in cantiere si sistema»' },
    'Daniele C.': { classe: 'Domatore di PLC Schneider', power: 'Mette in RUN la fabbrica dei giocattoli con un solo download', weakness: 'Il cavo Modbus che «ieri funzionava»' },
    'Alessandro R.': { classe: 'Rilevatore della Neve', power: 'Conta i fiocchi di neve uno per uno senza sbagliarne uno', weakness: 'Il disgelo improvviso' },
    'Emanuela': { classe: 'Scultrice di Modelli', power: 'Vede il 3D anche a occhi chiusi', weakness: 'Gli schizzi sul tovagliolo del bar' },
    'Paolo': { classe: 'Signore di Vino e Mozzarelle', power: 'Modella perfino il vapore della cioccolata calda', weakness: 'I file da 2 GB che non si aprono' },
    'Albert': { classe: 'Maestro del Tè', power: 'Parla fluentemente IFC, DWG e la lingua delle renne', weakness: 'I formati chiusi senza export' },
    'Andrea': { classe: 'Custode delle Griglie', power: 'Raddrizza le palline storte dell’albero con un’occhiata', weakness: 'Le griglie spostate «solo un pochino»' },
    'Loris': { classe: 'Federatore dei Modelli', power: 'Sincronizza il modello centrale anche dalla slitta in volo', weakness: 'Il modello centrale bloccato da chi è in ferie' },
    'Daniele V.': { classe: 'Revisore delle Planimetrie', power: 'Cambia un parametro e nasce un pupazzo di neve', weakness: 'I parametri condivisi rinominati' },
  },
  profiloBase: { classe: 'Eroe del BIM', power: 'Modella anche quello che non si vede', weakness: 'Revit che si chiude senza salvare' },
};
