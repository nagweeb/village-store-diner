// Builds the compact logo, the key mark, favicons, app icons and the social image
// from src/assets/brand/logo-full.svg and the two photo cutouts.
// Run: node scripts/make-brand.mjs
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const at = (p) => new URL(p, root);
const file = (p) => decodeURIComponent(at(p).pathname).replace(/^\/([A-Za-z]:)/, '$1');

const svg = await readFile(at('src/assets/brand/logo-full.svg'), 'utf8');
const paths = [...svg.matchAll(/<path fill="(#[0-9A-F]+)" d="([^"]+)"/gi)].map((m) => ({ fill: m[1], d: m[2] }));
const sub = (d, keep) =>
  (d.match(/M[^M]+/g) ?? []).filter((s) => {
    const [x, y] = s.slice(1).trim().split(/[ ,]+/).map(Number);
    return keep(x, y);
  }).join('').trim();

const navy = paths.find((p) => p.fill === '#14295C');
const red = paths.find((p) => p.fill === '#B3161B');
const gold = paths.find((p) => p.fill === '#F0C13C');
const upper = (_x, y) => y < 985;

// Header logo: name and "The Key to Keymar" ribbon, without the script tagline
const compact = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="36 20 1920 966" fill-rule="evenodd"><path fill="#fff" d="M200 846h1480v118H200z"/><path fill="#14295C" d="${sub(navy.d, upper)}"/><path fill="#B3161B" d="${sub(red.d, upper)}"/><path fill="#F0C13C" d="${gold.d}"/></svg>`;
await writeFile(at('src/assets/brand/logo.svg'), compact);

// The key from the ribbon, used as the site's small mark
const key = sub(gold.d, (x) => x < 900);
await writeFile(at('src/data/key-path.json'), JSON.stringify({ viewBox: '218 852 212 100', d: key }) + '\n');

const mark = (rx, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${rx}" fill="#14295C"/><g transform="translate(32 32) rotate(-45) scale(${s}) translate(-322 -901)" fill="#F7CB2E" fill-rule="evenodd"><path d="${key}"/></g></svg>`;
await writeFile(at('public/favicon.svg'), mark(12, 0.335));
await sharp(Buffer.from(mark(12, 0.335)), { density: 300 }).resize(48).png().toFile(file('public/favicon-48.png'));
for (const [n, s] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]])
  await sharp(Buffer.from(mark(0, 0.27)), { density: 600 }).resize(s).png().toFile(file(`public/${n}.png`));

// Social image: logo on the left, roadside sign and the storefront
const W = 1200, H = 630;
const scene = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#DCEAF0"/><circle cx="720" cy="360" r="190" fill="#F9E3A0"/><path d="M0 410Q300 300 640 390T1200 350V630H0Z" fill="#A9C2A0"/><path d="M0 450Q380 380 760 440T1200 410V630H0Z" fill="#7FA07B"/></svg>`;
const front = await sharp(file('src/assets/brand/storefront-cutout.png')).resize(W).extract({ left: 0, top: 0, width: W, height: 360 }).toBuffer();
const sign = await sharp(file('src/assets/brand/sign-cutout.png')).resize({ height: 560 }).toBuffer();
const logo = await sharp(Buffer.from(compact), { density: 90 }).resize(520).png().toBuffer();
await sharp(Buffer.from(scene)).composite([
  { input: sign, left: 770, top: 24 },
  { input: front, left: 0, top: 270 },
  { input: logo, left: 64, top: 48 },
]).jpeg({ quality: 86, mozjpeg: true }).toFile(file('public/social.jpg'));
console.log('brand files written', (compact.length / 1024).toFixed(0) + 'KB logo');

