import { Pt, polylineLength, spread } from '../../../core/geometry';

// Insegna da luna park: ogni lettera è disegnata come tratti spessi (linea centrale) su cui stanno le lampadine.
// Coordinate: lettere alte da y=40 a y=220, tratto largo 58. Si aggiungono lettere nuove in GLYPHS.

interface Stroke {
  d: Pt[];          // linea centrale del tratto, usata per disegnarlo
  bulbs?: Pt[];     // linea su cui mettere le lampadine, se diversa (es. gambo della T sotto la barra)
  closed?: boolean; // tratto chiuso (O, Q)
}
interface Glyph {
  w: number;                // distanza tra il tratto più a sinistra e quello più a destra
  pad?: [number, number];   // sporgenza del tratto oltre w a sinistra e a destra (29 = mezzo tratto verticale)
  strokes: Stroke[];
}

const TOP = 40, BOT = 220, MID = 130, HALF = 29, GAP = 40, MARGIN = 34;

/** arco di ellisse (angoli in gradi, 0 = destra, 90 = alto) */
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 24): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy - ry * Math.sin(a)];
  });

const GLYPHS: Record<string, Glyph> = {
  A: { w: 150, strokes: [{ d: [[0, BOT], [75, TOP], [150, BOT]] }, { d: [[38, 158], [112, 158]], bulbs: [[48, 158], [102, 158]] }] },
  B: { w: 112, strokes: [
    { d: [[0, BOT], [0, TOP], [55, TOP], ...arc(55, 85, 45, 45, 90, -90, 12), [0, MID]] },
    { d: [[0, MID], [65, MID], ...arc(65, 175, 45, 45, 90, -90, 12), [0, BOT]], bulbs: [[30, MID], [65, MID], ...arc(65, 175, 45, 45, 90, -90, 12), [30, BOT]] },
  ] },
  E: { w: 125, pad: [HALF, 0], strokes: [{ d: [[125, TOP], [0, TOP], [0, BOT], [125, BOT]] }, { d: [[0, MID], [100, MID]], bulbs: [[30, MID], [100, MID]] }] },
  G: { w: 150, strokes: [{ d: [...arc(75, MID, 75, 90, 35, 360, 30), [95, MID]] }] },
  I: { w: 0, strokes: [{ d: [[0, BOT], [0, TOP]] }] },
  K: { w: 135, strokes: [{ d: [[0, BOT], [0, TOP]] }, { d: [[130, TOP], [20, 128]] }, { d: [[50, 108], [135, BOT]] }] },
  M: { w: 180, strokes: [{ d: [[0, BOT], [0, TOP], [90, 150], [180, TOP], [180, BOT]] }] },
  N: { w: 130, strokes: [{ d: [[0, BOT], [0, TOP], [130, BOT], [130, TOP]] }] },
  O: { w: 150, strokes: [{ d: arc(75, MID, 75, 90, 0, 360, 36), closed: true }] },
  P: { w: 120, strokes: [{ d: [[0, BOT], [0, TOP], [65, TOP], ...arc(65, 95, 55, 55, 90, -90, 16), [25, 150]] }] },
  Q: { w: 160, strokes: [{ d: arc(75, MID, 75, 90, 0, 360, 36), closed: true }, { d: [[105, 178], [160, 232]] }] },
  R: { w: 125, strokes: [{ d: [[0, BOT], [0, TOP], [60, TOP], ...arc(60, 92, 52, 52, 90, -90, 14), [20, 144]] }, { d: [[55, 144], [125, BOT]] }] },
  T: { w: 170, pad: [0, 0], strokes: [{ d: [[0, TOP], [170, TOP]] }, { d: [[85, TOP], [85, BOT]], bulbs: [[85, BOT], [85, 78]] }] },
  W: { w: 190, strokes: [{ d: [[0, TOP], [45, BOT], [95, 95], [145, BOT], [190, TOP]] }] },
};

export interface Insegna {
  /** tracciati SVG delle lettere */
  paths: string[];
  /** lampadina k (in ordine di LED) → posizione */
  bulbs: Pt[];
  width: number;
  height: number;
}

const toPath = (s: Stroke) => 'M' + s.d.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L') + (s.closed ? 'Z' : '');

/** Compone la parola (solo lettere presenti in GLYPHS) e distribuisce n lampadine sui tratti in proporzione alla lunghezza */
export function buildInsegna(word: string, n: number): Insegna {
  const strokes: Stroke[] = [];
  let x = MARGIN;
  for (const ch of word.toUpperCase()) {
    const g = GLYPHS[ch];
    if (!g) throw new Error(`Lettera «${ch}» non disponibile per l'insegna`);
    const [padL, padR] = g.pad ?? [HALF, HALF];
    x += padL;
    const move = (p: Pt): Pt => [p[0] + x, p[1]];
    strokes.push(...g.strokes.map((s) => ({ d: s.d.map(move), bulbs: s.bulbs?.map(move), closed: s.closed })));
    x += g.w + padR + GAP;
  }
  const width = x - GAP + MARGIN;

  const lines = strokes.map((s) => {
    const pts = s.bulbs ?? s.d;
    return s.closed ? [...pts, pts[0]] : pts;
  });
  const len = lines.map(polylineLength);
  const total = len.reduce((a, b) => a + b, 0);
  const counts = len.map((l) => Math.floor((n * l) / total));
  const rest = len.map((l, i) => [(n * l) / total - counts[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; counts.reduce((a, b) => a + b, 0) < n; k++) counts[rest[k % rest.length][1]]++;
  const bulbs = lines.flatMap((pts, i) => {
    if (!counts[i]) return [];
    return strokes[i].closed ? spread(pts, counts[i] + 1).slice(0, counts[i]) : spread(pts, counts[i]);
  });

  return { paths: strokes.map(toPath), bulbs, width, height: 270 };
}
