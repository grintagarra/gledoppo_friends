// Filtro parolacce del trenino degli auguri: censor() copre la parola vietata con # lunghi uguale;
// grinchify() (usato dal trenino) copre TUTTO il messaggio e segna l'autore come Grinch.
// Riconosce anche lettere ripetute («merdaaa»), maiuscole, accenti e numeri/simboli al posto delle lettere
// («m3rd@», «c4zz0»). Le voci sono radici: coprono anche le parole che ne derivano (cazz → cazzo, cazzata…).
// Le voci con «$» alla fine valgono solo come parola intera (es. «culo» sì, «culla» no).

const WORDS = [
  // volgari
  'cazz', 'merd', 'stronz', 'coglion', 'puttan', 'vaffancul', 'fancul', 'minchi', 'incul', 'bocchin', 'pompin',
  'zoccol', 'troia$', 'troie$', 'troione$', 'bastard', 'fottut', 'fotter', 'sborr', 'trombat', 'mignott',
  'culo$', 'culi$', 'figa$', 'fighe$', 'suca$', 'sucami$', 'sucate$', 'rompicoglion', 'rompipalle$', 'cagat', 'pirla$',
  // insulti e discriminazioni
  'frocio$', 'froci$', 'ricchion', 'negro$', 'negri$', 'negra$', 'negre$', 'mongolo$', 'mongoloid', 'ritardat',
  'deficient', 'idiota$', 'idioti$', 'imbecill', 'cretin', 'demente$',
  // bestemmie
  'porco dio', 'porcodio', 'dio cane', 'diocane', 'dio porco', 'dioporco', 'dio boia', 'dioboia', 'dio bestia',
  'dio maiale', 'porca madonna', 'madonna puttana', 'madonna troia',
  // inglese
  'fuck', 'shit$', 'bitch', 'asshole', 'cunt$', 'dick$', 'motherfuck', 'bastard',
];

/** lettere «travestite» → lettera vera (stessa lunghezza, così le posizioni restano uguali) */
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '€': 'e', 'ì': 'i', 'í': 'i', 'à': 'a', 'á': 'a', 'è': 'e', 'é': 'e', 'ò': 'o', 'ó': 'o', 'ù': 'u', 'ú': 'u', 'k': 'c' };

const esc = (c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** «cazz» → c+a+z+z+ (lettere ripetute ok); lo spazio delle bestemmie accetta spazi e segni in mezzo */
function pattern(word) {
  const whole = word.endsWith('$');
  const w = whole ? word.slice(0, -1) : word;
  const body = [...w].map((c) => (c === ' ' ? '[^a-z]*' : `${esc(c)}+`)).join('');
  // inizio parola; fine: parola intera, oppure la radice più il resto della parola
  return `(?<![a-z])${body}${whole ? '(?![a-z])' : '[a-z]*'}`;
}

const RE = new RegExp(WORDS.map(pattern).join('|'), 'g');

/** il testo da confrontare: minuscolo e senza travestimenti, lungo esattamente come l'originale */
function normalize(text) {
  return [...text].map((c) => {
    const l = c.toLowerCase();
    return (LEET[l] ?? l).length === 1 ? (LEET[l] ?? l) : c;
  });
}

/** sostituisce ogni parolaccia con tanti # quante sono le sue lettere */
export function censor(text) {
  if (typeof text !== 'string' || !text) return text;
  const chars = [...text];
  const norm = normalize(text).join('');
  // normalize lavora per caratteri (non per unità UTF-16): ricostruisco gli indici per carattere
  const idx = [];
  let u = 0;
  for (const c of normalize(text)) {
    idx.push(u);
    u += c.length;
  }
  const at = (unit) => idx.findIndex((x) => x >= unit);
  for (const m of norm.matchAll(RE)) {
    const from = at(m.index);
    const to = at(m.index + m[0].length);
    for (let i = from; i < (to < 0 ? chars.length : to); i++) if (/\S/.test(chars[i])) chars[i] = '#';
  }
  return chars.join('');
}

/** c'erano parolacce? */
export const hasProfanity = (text) => censor(text) !== text;

/**
 * Messaggio del trenino: se c'è anche una sola parolaccia chi l'ha scritto è un Grinch,
 * e tutto il messaggio viene coperto con # (gli spazi restano, così si vede la forma).
 */
export function grinchify(text) {
  if (typeof text !== 'string' || !hasProfanity(text)) return { text, grinch: false };
  return { text: text.replace(/\S/gu, '#'), grinch: true };
}
