import { Person } from '../../../core/models';

// Scene della regia luci: ogni scena dice cosa fare alla persona k di n (in ordine di LED).
// Nei messaggi, {reparto} viene sostituito con il nome del reparto.
export type SceneId = 'tutti' | 'ipm' | 'natale' | 'onda' | 'sipario';

export interface Scene {
  id: SceneId;
  name: string;
  hint: string;
  preview: string[];
  log: string;
  done: string;
  patch: (p: Person, k: number, n: number) => Partial<Pick<Person, 'on' | 'color'>>;
}

/** colore HSL (h in gradi, s e l tra 0 e 1) → #rrggbb */
const hsl = (h: number, s: number, l: number) => {
  const f = (n: number) => {
    const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

const VIVID = ['#ff2d55', '#ffcc00', '#00e676', '#00b0ff', '#d500f9'];
const NATALE = ['#ff1a1a', '#00e64d', '#fff1d6'];

export const SCENES: Scene[] = [
  { id: 'tutti', name: 'Tutti in scena', hint: 'azzera e accende tutti a colori vivaci', preview: VIVID,
    log: 'Si riparte da zero…', done: '✓ Tutto il reparto è in scena', patch: (_p, k) => ({ on: true, color: VIVID[k % VIVID.length] }) },
  { id: 'ipm', name: 'Colori IPM', hint: 'bordeaux e oro alternati', preview: ['#a8283d', '#f0d283', '#a8283d', '#f0d283'],
    log: 'Bordeaux, oro, bordeaux, oro…', done: '✓ Il reparto veste IPM', patch: (_p, k) => ({ on: true, color: k % 2 ? '#f0d283' : '#a8283d' }) },
  { id: 'natale', name: 'Natale', hint: 'rosso, verde e bianco caldo', preview: [...NATALE, ...NATALE.slice(0, 2)],
    log: 'Arriva lo spirito natalizio…', done: '✓ Buon Natale dal reparto {reparto}', patch: (_p, k) => ({ on: true, color: NATALE[k % 3] }) },
  { id: 'onda', name: 'Onda', hint: 'dal fucsia all’azzurro, in sequenza', preview: ['#ff00cc', '#aa00ff', '#2962ff', '#00e5ff'],
    log: 'Parte l’onda…', done: '✓ Onda completata', patch: (_p, k, n) => ({ on: true, color: hsl(310 - (n > 1 ? k / (n - 1) : 0) * 125, 1, 0.5) }) },
  { id: 'sipario', name: 'Sipario', hint: 'spegne tutti, uno alla volta', preview: ['#4a2a30', '#4a2a30', '#4a2a30', '#4a2a30'],
    log: 'Cala il sipario…', done: '✓ Sipario chiuso. Applausi.', patch: () => ({ on: false }) },
];
