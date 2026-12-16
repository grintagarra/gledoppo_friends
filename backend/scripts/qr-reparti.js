// QR code dei reparti: ognuno apre la pagina del reparto, che chiede il PIN personale.
//   npm run qr -- http://172.16.12.112:8080
// Scrive in ../qr/: <reparto>.svg e <reparto>.png, e da stampare in A4:
//   qr-cartellini.pdf  6 cartellini su un foglio, da ritagliare lungo il tratteggio
//   qr-poster-a4.pdf   un reparto per foglio, QR grande da appendere
//   qr-quadrati.pdf    quadrati 40 × 40 mm da ritagliare (una riga per reparto, 2 fogli), QR 24 mm
//   qr-quadrati-singoli.pdf  un quadrato 40 × 40 mm per reparto + uno «IPM Game» accanto a ognuno, su un foglio
//   qr-home-pin.pdf    QR della home e, sotto, i PIN per reparto (da pin-persone.csv, amministratori esclusi): riservato
// (più i .html da cui sono generati; i PDF servono Chrome/Chromium, CHROME=/percorso per sceglierlo).
// Se cambia l'indirizzo del server, rilanciare con quello nuovo e ristampare.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import QRCode from 'qrcode';
import { DEPARTMENTS } from '../src/store.js';
import { ADMINS } from '../src/auth.js';

const NAMES = { it: 'IT', 'mkt-qa': 'MKT-QA', 'area-tecnica': 'Area Tecnica', gare: 'Gare', amministrazione: 'Amministrazione', owner: 'Owner' };
const base = (process.argv[2] ?? '').replace(/\/+$/, '');
if (!/^https?:\/\/[^/]+$/.test(base)) {
  console.error('Uso: npm run qr -- http://<indirizzo del server>:8080');
  process.exit(1);
}
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../qr');
await fs.mkdir(out, { recursive: true });

const opts = { errorCorrectionLevel: 'M', margin: 2, color: { dark: '#2a050d', light: '#ffffff' } };
const cards = [];
for (const slug of DEPARTMENTS.filter((d) => d !== 'scorta')) {
  const url = `${base}/${slug}`;
  const svg = await QRCode.toString(url, { ...opts, type: 'svg' });
  const svgTight = await QRCode.toString(url, { ...opts, margin: 0, type: 'svg' });
  await fs.writeFile(path.join(out, `${slug}.svg`), svg);
  await QRCode.toFile(path.join(out, `${slug}.png`), url, { ...opts, width: 1024 });
  cards.push({ slug, name: NAMES[slug] ?? slug, url, svg, svgTight });
  console.log(`${NAMES[slug] ?? slug}: ${url}`);
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const page = (title, css, body) => `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Georgia, 'Times New Roman', serif; color: #2a050d; background: #fff; }
  .kicker { margin: 0; font-style: italic; color: #a8283d; }
  h2 { margin: 0; letter-spacing: .5px; }
  .qr svg { display: block; margin: auto; }
  .url { margin: 0; font-family: ui-monospace, 'DejaVu Sans Mono', monospace; color: #6b4a50; word-break: break-all; }
${css}
</style>
</head>
<body>
${body}
</body>
</html>
`;

// 1) cartellini: 6 per foglio A4 (2 × 3), con linee tratteggiate per ritagliarli
const cartellini = page('QR code dei reparti – cartellini', `
  @page { size: A4; margin: 0; }
  .sheet { width: 210mm; height: 297mm; display: grid; grid-template-columns: repeat(2, 105mm); grid-auto-rows: 99mm; }
  .card { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.6mm;
          border: .3mm dashed #bbb; text-align: center; break-inside: avoid; }
  .frame { position: absolute; inset: 5mm; border: .6mm solid #a8283d; border-radius: 4mm; box-shadow: inset 0 0 0 1.2mm #fff, inset 0 0 0 1.6mm #d4a437; }
  .kicker { font-size: 11pt; }
  h2 { font-size: 19pt; }
  .qr svg { width: 52mm; height: 52mm; }
  .hint { margin: 0; font-size: 10.5pt; }
  .url { font-size: 7.5pt; }
`, `<main class="sheet">
${cards.map((c) => `  <section class="card">
    <span class="frame"></span>
    <p class="kicker">Buon Natale da IPM</p>
    <h2>Reparto ${esc(c.name)}</h2>
    <div class="qr">${c.svg}</div>
    <p class="hint">Inquadra e inserisci il tuo PIN</p>
    <p class="url">${esc(c.url)}</p>
  </section>`).join('\n')}
</main>`);

// 2) poster: un reparto per foglio A4, QR grande da appendere
const poster = page('QR code dei reparti – poster A4', `
  @page { size: A4; margin: 0; }
  .poster { width: 210mm; height: 297mm; padding: 14mm; break-after: page; display: flex; }
  .poster:last-child { break-after: auto; }
  .inner { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6mm; text-align: center;
           border: 1.2mm solid #a8283d; border-radius: 8mm; box-shadow: inset 0 0 0 3mm #fff, inset 0 0 0 4mm #d4a437; }
  .kicker { font-size: 26pt; }
  h2 { font-size: 46pt; }
  .qr svg { width: 135mm; height: 135mm; }
  .hint { margin: 0; font-size: 22pt; }
  .url { font-size: 12pt; }
`, cards.map((c) => `<section class="poster"><div class="inner">
  <p class="kicker">Buon Natale da IPM</p>
  <h2>Reparto ${esc(c.name)}</h2>
  <div class="qr">${c.svg}</div>
  <p class="hint">Inquadra e inserisci il tuo PIN</p>
  <p class="url">${esc(c.url)}</p>
</div></section>`).join('\n'));

// 3) quadrati: QR da ritagliare, 40 × 40 mm (linea tratteggiata compresa), una riga per reparto (COPIE quadrati per riga)
// QR da 24 mm: resta un margine bianco di 6-9 mm dal bordo del quadrato. In A4 stanno 4 quadrati per riga, 3 reparti per foglio.
const COPIE = 4;
// quadrato e foglio in comune tra qr-quadrati (COPIE per reparto) e qr-quadrati-singoli (uno per reparto)
const SQUARE_CSS = `
  @page { size: A4; margin: 10mm 8mm; }
  .note { margin: 0 0 5mm; font: 9pt system-ui, sans-serif; color: #6b4a50; }
  .row { display: grid; grid-template-columns: repeat(4, 40mm); gap: 4mm; margin-bottom: 6mm; }
  .disc { position: relative; width: 40mm; height: 40mm; background: #fff; border: .25mm dashed #999; flex: none; }
  .disc .qr svg { position: absolute; left: 8mm; top: 6.9mm; width: 24mm; height: 24mm; }
  .disc .name.long { font-size: 4.8pt; letter-spacing: 0; }
  .disc .name { position: absolute; left: 0; right: 0; bottom: 2.7mm; text-align: center; font-size: 6.1pt; font-weight: bold; letter-spacing: .2px; color: #a8283d; }
  .disc .top { position: absolute; left: 0; right: 0; top: 2.5mm; text-align: center; font-size: 5.3pt; font-style: italic; color: #a8283d; }
`;
const SQUARE_NOTE = '<p class="note">Stampa al 100% (dimensione reale). Ritaglia lungo il quadrato tratteggiato: 40 × 40 mm, QR 24 mm.</p>';
const square = (c) =>
  `<div class="disc"><span class="top">Buon Natale da IPM</span><div class="qr">${c.svgTight}</div><span class="name${c.name.length > 10 ? ' long' : ''}">${esc(c.name.toUpperCase())}</span></div>`;

const quadrati = page('QR code dei reparti – quadrati 40 × 40 mm', `${SQUARE_CSS}
  .group { break-inside: avoid; }
  .group:nth-of-type(4) { break-before: page; }
  .label { display: block; margin: 0 0 1.5mm 1mm; font-size: 9pt; font-weight: bold; color: #a8283d; }
`, `<main>
  ${SQUARE_NOTE}
${cards.map((c) => `  <div class="group"><span class="label">${esc(c.name)}</span><div class="row">${square(c).repeat(COPIE)}</div></div>`).join('\n')}
</main>`);

// 4) quadrati singoli: un quadrato 40 × 40 mm per reparto, ognuno affiancato dal quadrato «IPM Game», tutti su un foglio.
// ipm-game.png (in qr/) è un QR fornito già fatto e va usato com'è: 1000 px, codice tra i px 97 e 903.
// Lo mostro a 24 mm di codice come gli altri nascondendo solo il suo bordo bianco (24 × 1000/806 = 29,777 mm; 24 × 97/806 = 2,888 mm).
const IPM_GAME = 'ipm-game.png';
const hasIpmGame = await fs.access(path.join(out, IPM_GAME)).then(() => true, () => false);
if (!hasIpmGame) console.log(`qr/${IPM_GAME} non trovato: qr-quadrati-singoli senza «IPM Game».`);
const ipmGame = `<div class="disc"><span class="top">Buon Natale da IPM</span><div class="qr img"><img src="${IPM_GAME}" alt="QR IPM Game"></div><span class="name">IPM GAME</span></div>`;
const quadratiSingoli = page('QR code dei reparti – un quadrato 40 × 40 mm per reparto', `${SQUARE_CSS}
  .disc .qr.img { position: absolute; left: 8mm; top: 6.9mm; width: 24mm; height: 24mm; overflow: hidden; }
  .disc .qr.img img { position: absolute; left: -2.888mm; top: -2.888mm; width: 29.777mm; height: 29.777mm; }
`, `<main>
  ${SQUARE_NOTE}
  <div class="row">${cards.map((c) => square(c) + (hasIpmGame ? ipmGame : '')).join('')}</div>
</main>`);

// 5) home + PIN: un foglio A4 con il QR della home e sotto, per reparto, il PIN di ogni persona (da qr/pin-persone.csv).
// Gli amministratori (ADMINS) non sono nell'elenco. Contiene i PIN: è riservato, non va appeso.
const homeUrl = `${base}/`;
const homeSvg = await QRCode.toString(homeUrl, { ...opts, type: 'svg' });
await QRCode.toFile(path.join(out, 'home.png'), homeUrl, { ...opts, width: 1024 });
await fs.writeFile(path.join(out, 'home.svg'), homeSvg);
const csvPin = await fs.readFile(path.join(out, 'pin-persone.csv'), 'utf8').catch(() => '');
const pinRows = csvPin.trim().split(/\r?\n/).slice(1).map((l) => l.split(';')).filter((r) => r.length >= 3 && !ADMINS.includes(r[0]));
if (!pinRows.length) console.log('qr/pin-persone.csv non trovato o vuoto: qr-home-pin senza PIN.');
// solo su questo foglio: le persone di Owner stanno nel riquadro di Amministrazione (il loro reparto vero non cambia)
const PIN_GROUP = { owner: 'amministrazione' };
const pinGroup = (dept) => PIN_GROUP[dept] ?? dept;
// a destra Area Tecnica (il reparto più grande), a sinistra gli altri, due per riga
const PIN_DESTRA = 'area-tecnica';
const pinBox = (g) => `      <section class="dept"><h3>${esc(g.name)}</h3><table>${g.people.map(([nome, , pin]) => `<tr><td>${esc(nome)}</td><td class="pin">${esc(pin)}</td></tr>`).join('')}</table></section>`;
const pinGroups = cards.map((c) => ({ ...c, people: pinRows.filter(([, dept]) => pinGroup(dept) === c.slug) })).filter((g) => g.people.length);
const homePin = page('IPM – QR della home e PIN per reparto', `
  @page { size: A4; margin: 0; }
  .sheet { width: 210mm; height: 297mm; padding: 12mm 14mm; display: flex; flex-direction: column; align-items: center; }
  .head { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 2mm; }
  .kicker { font-size: 15pt; }
  h1 { margin: 0; font-size: 26pt; letter-spacing: .5px; }
  .qr svg { width: 72mm; height: 72mm; }
  .url { font-size: 10pt; }
  .rule { width: 100%; margin: 6mm 0 5mm; border: 0; border-top: .6mm solid #a8283d; box-shadow: 0 1mm 0 #d4a437; }
  h2.sub { font-size: 14pt; margin-bottom: 4mm; }
  .depts { width: 100%; display: grid; grid-template-columns: 2fr 1fr; gap: 4mm; align-items: start; }
  .depts .col { display: grid; gap: 4mm; align-items: start; }
  .depts .sx { grid-template-columns: 1fr 1fr; }
  .dept { border: .4mm solid #a8283d; border-radius: 3mm; padding: 2.5mm 3.5mm 3mm; break-inside: avoid; }
  .dept h3 { margin: 0 0 1.5mm; font-size: 12pt; color: #a8283d; border-bottom: .3mm solid #d4a437; padding-bottom: 1mm; }
  .dept table { width: 100%; border-collapse: collapse; font-size: 10.5pt; }
  .dept td { padding: .7mm 0; }
  .dept td.pin { text-align: right; font-family: ui-monospace, 'DejaVu Sans Mono', monospace; font-weight: bold; letter-spacing: 1px; }
  .foot { margin-top: auto; font: 8.5pt system-ui, sans-serif; color: #6b4a50; text-align: center; }
`, `<main class="sheet">
  <div class="head">
    <p class="kicker">Buon Natale da IPM</p>
    <h1>L'albero delle luci</h1>
    <div class="qr">${homeSvg}</div>
    <p class="url">${esc(homeUrl)}</p>
  </div>
  <hr class="rule">
  <h2 class="sub">PIN personali per reparto</h2>
  <div class="depts">
    <div class="col sx">
${pinGroups.filter((g) => g.slug !== PIN_DESTRA).map(pinBox).join('\n')}
    </div>
    <div class="col dx">
${pinGroups.filter((g) => g.slug === PIN_DESTRA).map(pinBox).join('\n')}
    </div>
  </div>
  <p class="foot">Riservato: contiene i PIN personali. Ognuno entra con il proprio PIN dalla home (🔑) o dal QR del suo reparto.</p>
</main>`);

await fs.rm(path.join(out, 'qr-reparti.html'), { force: true });
const files = { 'qr-cartellini.html': cartellini, 'qr-poster-a4.html': poster, 'qr-quadrati.html': quadrati, 'qr-quadrati-singoli.html': quadratiSingoli, 'qr-home-pin.html': homePin };
for (const [name, html] of Object.entries(files)) await fs.writeFile(path.join(out, name), html);

// PDF pronti da stampare, se c'è Chrome/Chromium (CHROME=/percorso per sceglierlo)
const chrome = [process.env.CHROME, 'chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'].filter(Boolean)
  .find((bin) => spawnSync(bin, ['--version'], { stdio: 'ignore' }).status === 0);
if (!chrome) console.log('\nChrome/Chromium non trovato: apri i file .html e stampa (A4, margini nessuno, grafica di sfondo attiva).');
for (const name of Object.keys(files)) {
  if (!chrome) break;
  const pdf = path.join(out, name.replace('.html', '.pdf'));
  const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, pathToFileURL(path.join(out, name)).href],
    { stdio: 'ignore', timeout: 60000 });
  console.log(r.status === 0 ? `PDF: ${pdf}` : `PDF non creato per ${name} (stampa l'HTML dal browser)`);
}
console.log(`\nFile in ${out}`);
