export type Pt = [number, number];

/** n punti equidistanti lungo una spezzata, estremi compresi */
export function spread(pts: Pt[], n: number): Pt[] {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, k) => {
    let d = n > 1 ? (k * total) / (n - 1) : total / 2;
    let i = 0;
    while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
    const t = Math.min(1, d / seg[i]);
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
  });
}

/** lunghezza di una spezzata */
export function polylineLength(pts: Pt[]): number {
  return pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
}

/** numero pseudo-casuale stabile a partire da un testo, così i valori non cambiano a ogni visita */
export function seeded(text: string, salt: number, min: number, max: number) {
  let h = salt * 2654435761;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 2246822519);
  return (min + (((h >>> 0) % 1000) / 1000) * (max - min)) | 0;
}
