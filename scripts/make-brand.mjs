// Draws the wordmark, the ampersand mark, app icons and the social image.
// Letterforms: Libre Caslon (SIL Open Font License), spaced by hand and turned into outlines.
// Run: node scripts/make-brand.mjs
import opentype from 'opentype.js';
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const file = (p) => decodeURIComponent(new URL(p, root).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const load = async (p) => {
  const b = await readFile(file(`node_modules/@fontsource/${p}.woff`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const roman = await load('libre-caslon-text/files/libre-caslon-text-latin-400-normal');
const italic = await load('libre-caslon-text/files/libre-caslon-text-latin-400-italic');
const display = await load('libre-caslon-display/files/libre-caslon-display-latin-400-normal');

const round = (d) => d.replace(/-?\d+\.\d+/g, (n) => ' ' + +(+n).toFixed(1));
/** Sets a run of text glyph by glyph with tracking, returns its outline and end position. */
function set(font, text, x, y, size, track = 0) {
  const k = size / font.unitsPerEm;
  let d = '', prev = null;
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    if (prev) x += font.getKerningValue(prev, g) * k;
    d += g.getPath(x, y, size).toPathData(2);
    x += g.advanceWidth * k + track;
    prev = g;
  }
  return { d: round(d), x };
}

// Wordmark: "The Village Store & Diner" with the larger italic ampersand sitting between the two halves
const S = 100, base = 84, t = 1.5;
const a = set(roman, 'The Village Store', 0, base, S, t);
const amp = set(italic, '&', a.x + 18, base + 1, S * 1.16);
const b = set(roman, 'Diner', amp.x + 30, base, S, t);
const wordmark = { viewBox: `0 0 ${Math.ceil(b.x)} 112`, text: a.d + b.d, amp: amp.d };

// The ampersand alone, centered in a 100 unit square
const raw = italic.charToGlyph('&').getPath(0, 0, 100).getBoundingBox();
const fit = 100 / Math.max(raw.x2 - raw.x1, raw.y2 - raw.y1);
const cx = ((raw.x1 + raw.x2) / 2) * fit, cy = ((raw.y1 + raw.y2) / 2) * fit;
const mark = round(italic.charToGlyph('&').getPath(50 - cx, 50 - cy, 100 * fit).toPathData(2));
await writeFile(file('src/data/brand.json'), JSON.stringify({ wordmark, mark }) + '\n');

// Icons
const icon = (inner, pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#183C2D"/><g transform="translate(${pad} ${pad}) scale(${(100 - pad * 2) / 100})"><path d="${inner}" fill="#F7F3E9"/></g></svg>`;
await writeFile(file('public/favicon.svg'), icon(mark, 16));
await sharp(Buffer.from(icon(mark, 16)), { density: 300 }).resize(48).png().toFile(file('public/favicon-48.png'));
for (const [n, s] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]])
  await sharp(Buffer.from(icon(mark, 25)), { density: 600 }).resize(s).png().toFile(file(`public/${n}.png`));

// Social image: the French toast and the name
const W = 1200, H = 630;
const l1 = set(display, 'The Village', 72, 420, 104, -1), l2 = set(display, 'Store', 72, 526, 104, -1);
const la = set(italic, '&', l2.x + 24, 526, 106), l3 = set(display, 'Diner', la.x + 20, 526, 104, -1);
const over = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#1a1712" stop-opacity=".7"/><stop offset=".38" stop-color="#1a1712" stop-opacity=".5"/><stop offset=".6" stop-color="#1a1712" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/><path d="${l1.d}${l2.d}${l3.d}" fill="#F7F3E9"/><path d="${la.d}" fill="#B79A62"/><path d="${set(roman, 'Keymar, Maryland', 76, 96, 28, 0.3).d}" fill="#F7F3E9"/></svg>`;
await sharp(file('src/assets/photos/hero.jpg')).resize(1400).extract({ left: 160, top: 90, width: W, height: H }).composite([{ input: Buffer.from(over) }]).jpeg({ quality: 86, mozjpeg: true }).toFile(file('public/social.jpg'));
console.log('brand files written');
