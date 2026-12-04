import { OffertaIcona } from '../../shared/offerta-icon/offerta-icon.component';

// Tutto ciò che cambia da un reparto all'altro. Ogni reparto ha il suo file in dipartimenti/<slug>/<slug>.reparto.ts.

/** Scheda da personaggio di una persona */
export interface Profilo {
  classe: string;
  power: string;    // superpotere
  weakness: string; // kryptonite
}

export interface Reparto {
  /** slug del reparto (vedi core/departments.ts): è anche la route aperta dal QR code, es. /gare */
  slug: string;
  /** nome breve, usato nei testi come «reparto <name>» */
  name: string;
  /** parola dell'insegna luminosa (solo lettere disponibili in insegna.ts) */
  insegna: string;
  /** scritta in corsivo sopra l'insegna */
  kicker: string;
  title: string;
  intro: string;
  footnote: string;
  /** etichetta in testa ai badge, es. "Backstage pass · IT" */
  pass: string;
  /** livelli di accesso scherzosi, assegnati in modo stabile a ogni persona */
  accessi: string[];
  /** cosa sta facendo chi ha la luce spenta */
  assenze: string[];
  /** pulsante che spegne e riaccende tutte le luci del reparto: tre messaggi (inizio, a metà, fine) */
  riavvio: { label: string; log: [string, string, string] };
  /** minigioco «Chi offre…?» del reparto (anche nel tabellone della home) */
  offerta: {
    domanda: string;   // es. «Chi offre gli gnocchi?»
    icona: OffertaIcona;
    /** battuta sul vincitore nel tabellone: {nome} = chi offre */
    battuta: string;
    /** battuta finché nessuno ha girato la ruota */
    attesa: string;
  };
  profili: Record<string, Profilo>;
  /** scheda per chi non è in profili */
  profiloBase: Profilo;
}
