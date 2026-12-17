// Builds the Hamburg Hbf favicon set.
//   node tools/favicons/build.mjs
// also refreshes the app's public/ assets: logo.svg, wordmark.svg, favicon.svg/.ico (Pixel Day 32)
// apple-touch-icon.png and og-image.png (1200×630 link preview)
// 1. writes the pixel-art SVGs into tools/favicons/src/
// 2. rasterises every SVG in src/ to PNGs (16, 32, 48, 64, 180, 512) + a favicon.ico (16/32/48)
// 3. writes tools/favicons/index.html, a self-contained preview sheet
import { harbor } from "./harbor.mjs";
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const out = join(here, 'out');

// ---------- pixel art ----------
const pixelSvg = (grid, palette, title) => {
  const h = grid.length, w = grid[0].length;
  let rects = '';
  grid.forEach((row, y) => {
    if (row.length !== w) throw new Error(`${title}: row ${y} is ${row.length} wide, expected ${w}`);
    for (let x = 0; x < w; ) {
      const k = row[x];
      let n = 1;
      while (x + n < w && row[x + n] === k) n++;
      if (k !== '.' && k !== ' ') {
        if (!palette[k]) throw new Error(`${title}: no colour for "${k}"`);
        rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${palette[k]}"/>`;
      }
      x += n;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"><title>${title}</title>${rects}</svg>\n`;
};

// 16×16 hand-placed: the glazed gable over the arcaded concourse
const gable16 = [
  '.....KKKKKK.....',
  '...KKAAAAAAKK...',
  '..KAAgMggMgAAK..',
  '.KAAggMggMggAAK.',
  '.KAgggMggMgggAK.',
  'KAMMMMMMMMMMMMAK',
  'KAGgggMGgMggGgAK',
  'KAgGggMgGMgGggAK',
  'KAMMMMMMMMMMMMAK',
  'KAgggGMggMGgggAK',
  'KAggGgMggMggggAK',
  'KssssssssssssssK',
  'KSDDSSSDDSSSDDSK',
  'KSDDSSSDDSSSDDSK',
  'KSDDSSSDDSSSDDSK',
  'KKKKKKKKKKKKKKKK',
];
const gablePalette = {
  K: '#2b2426', A: '#8a7262', g: '#9fd0f2', G: '#5d9fd3', M: '#2f3f55',
  S: '#d4ad74', s: '#a98650', D: '#3b2d2b',
};

// 32×32 procedural: two clock towers flanking the gable
const scene32 = (night) => {
  const W = 32, g = Array.from({ length: W }, () => Array(W).fill('B'));
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < W) g[y][x] = c; };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
  const cx = 16, cy = 15, bottom = 25;
  const inArch = (x, y, rx, ry) => {
    const px = x + 0.5, py = y + 0.5;
    if (py > bottom) return false;
    if (py >= cy) return Math.abs(px - cx) <= rx;
    const dx = (px - cx) / rx, dy = (py - cy) / ry;
    return dx * dx + dy * dy <= 1;
  };
  if (night) for (const [x, y] of [[9, 2], [21, 1], [27, 3], [14, 1], [3, 1], [29, 8], [18, 3]]) set(x, y, '*');
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (inArch(x, y, 10.5, 11)) set(x, y, 'K');
    if (inArch(x, y, 9.5, 10)) set(x, y, 'A');
    if (inArch(x, y, 7.5, 8.2)) {
      const mull = [11, 15, 16, 20].includes(x) || [13, 18, 22].includes(y);
      const shine = !night && (x + y) % 10 < 2;
      const lit = night && (x * 7 + y * 3) % 11 === 0;
      set(x, y, mull ? 'M' : shine || lit ? 'g' : 'G');
    }
  }
  // towers
  for (const x0 of [0, 25]) {
    rect(x0, 11, x0 + 6, 29, 'K');
    rect(x0 + 1, 11, x0 + 5, 29, 'S');
    rect(x0 + 1, 11, x0 + 1, 29, 's');
    rect(x0, 10, x0 + 6, 10, 'R');
    rect(x0 + 1, 9, x0 + 5, 9, 'R');
    rect(x0 + 2, 8, x0 + 4, 8, 'R');
    rect(x0 + 2, 6, x0 + 4, 7, 'L');
    set(x0 + 3, 5, 'R'); set(x0 + 3, 4, 'R');
    const clock = ['.CCC.', 'CCKCC', 'CCKKC', 'CCCCC', '.CCC.'];
    clock.forEach((r, dy) => [...r].forEach((c, dx) => c !== '.' && set(x0 + 1 + dx, 13 + dy, c)));
    set(x0 + 3, 20, 'W'); rect(x0 + 2, 21, x0 + 4, 23, 'W');
  }
  // concourse base with arched doorways
  rect(7, 25, 24, 25, 's');
  rect(7, 26, 24, 29, 'S');
  for (const x0 of [9, 14, 20]) {
    const w = x0 === 14 ? 4 : 3;
    rect(x0 + 1, 26, x0 + w - 2, 26, 'D');
    rect(x0, 27, x0 + w - 1, 29, 'D');
  }
  rect(0, 30, 31, 31, 'P');
  rect(0, 30, 31, 30, 'p');
  return g.map((r) => r.join(''));
};
const dayPalette = {
  B: '#cfe8f7', K: '#2b2426', A: '#8a7262', G: '#5d9fd3', g: '#a8d8f5', M: '#2f3f55',
  S: '#d9b47a', s: '#b08950', R: '#4b3a3c', L: '#2f2629', C: '#f6f1e4', W: '#3a4a63',
  D: '#3b2d2b', P: '#9aa3ab', p: '#7d868f',
};
const nightPalette = {
  B: '#0f1d36', '*': '#e6edff', K: '#070b16', A: '#4a3d38', G: '#ffc24f', g: '#fff0b8', M: '#5a3e22',
  S: '#76624d', s: '#5a4a3b', R: '#2a2228', L: '#1d171b', C: '#fff3c4', W: '#ffc24f',
  D: '#ffb547', P: '#2f3746', p: '#3d4759',
};

// 48×48 procedural: the app logo, the Pixel Day scene with more detail
const logo48 = () => {
  const W = 48, g = Array.from({ length: W }, () => Array(W).fill('B'));
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < W) g[y][x] = c; };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
  const stamp = (x0, y0, rows) => rows.forEach((r, dy) => [...r].forEach((c, dx) => c !== '.' && set(x0 + dx, y0 + dy, c)));
  // sky: lighter band near the horizon, two clouds
  rect(0, 24, 47, 47, 'b');
  stamp(27, 1, ['..cccc...', '.cccccccc', 'cccccccc.']);
  stamp(11, 3, ['.ccc..', 'cccccc']);
  // gable arch
  const cx = 24, cy = 22, bottom = 37;
  const inArch = (x, y, rx, ry) => {
    const px = x + 0.5, py = y + 0.5;
    if (py > bottom) return false;
    if (py >= cy) return Math.abs(px - cx) <= rx;
    const dx = (px - cx) / rx, dy = (py - cy) / ry;
    return dx * dx + dy * dy <= 1;
  };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (inArch(x, y, 15.5, 16.5)) set(x, y, 'K');
    if (inArch(x, y, 14.5, 15.5)) set(x, y, 'A');
    if (inArch(x, y, 13, 14)) set(x, y, 'a');
    if (inArch(x, y, 12, 13)) {
      const mull = [15, 19, 23, 24, 28, 32].includes(x) || [15, 21, 27, 32].includes(y);
      const shine = (x + y) % 13 < 2;
      const deep = ((x * 31 + y * 17) % 23) < 3;
      set(x, y, mull ? 'M' : shine ? 'g' : deep ? 'H' : 'G');
    }
  }
  // clock towers
  for (const x0 of [0, 38]) {
    rect(x0, 14, x0 + 9, 43, 'K');
    rect(x0 + 1, 14, x0 + 8, 43, 'S');
    rect(x0 + 1, 14, x0 + 2, 43, 'h');
    rect(x0 + 7, 14, x0 + 8, 43, 's');
    for (const y of [23, 34]) rect(x0 + 1, y, x0 + 8, y, 'A');
    // hip roof, lantern, spire
    rect(x0, 13, x0 + 9, 13, 'K');
    rect(x0, 12, x0 + 9, 12, 'R');
    rect(x0 + 1, 11, x0 + 8, 11, 'R');
    rect(x0 + 2, 10, x0 + 7, 10, 'R');
    rect(x0 + 3, 9, x0 + 6, 9, 'R');
    for (let y = 9; y <= 12; y++) for (let x = x0 + 5; x <= x0 + 9; x++) if (g[y][x] === 'R') set(x, y, 'r');
    rect(x0 + 3, 6, x0 + 6, 8, 'L');
    set(x0 + 4, 7, 'C'); set(x0 + 5, 7, 'C');
    rect(x0 + 3, 5, x0 + 6, 5, 'R');
    rect(x0 + 4, 2, x0 + 5, 4, 'R');
    rect(x0 + 4, 1, x0 + 5, 1, 'K');
    // clock
    stamp(x0 + 2, 16, ['.KKKK.', 'KCCKCK', 'KCCKKK', 'KCCCCK', 'KCCCCK', '.KKKK.']);
    // arched windows
    stamp(x0 + 3, 26, ['.WW.', 'WWWW', 'WgWW', 'WWWW', 'WWWW', 'WWWW', 'hhhh']);
    stamp(x0 + 3, 36, ['.WW.', 'WWWW', 'WWWW', 'WWWW', 'hhhh']);
  }
  // concourse with three arched doorways
  rect(10, 37, 37, 37, 'A');
  rect(10, 38, 37, 43, 'S');
  rect(10, 38, 37, 38, 'h');
  for (const x0 of [13, 22, 31]) stamp(x0, 39, ['.DD.', 'DWWD', 'DDDD', 'DDDD', 'DDDD']);
  // pavement
  rect(0, 44, 47, 44, 'p');
  rect(0, 45, 47, 47, 'P');
  for (const x of [3, 11, 20, 27, 36, 44]) set(x, 46, 'p');
  return g.map((r) => r.join(''));
};
const logoPalette = {
  ...dayPalette, b: '#e2f1fa', c: '#ffffff', a: '#6f5a4d', H: '#4a8cc4', h: '#ead1a0', r: '#3a2d2f',
};

// 5×7 pixel font (with descenders) for the wordmark
const glyphs = {
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#', '.....', '.....'],
  a: ['.....', '.....', '.###.', '....#', '.####', '#...#', '.####', '.....', '.....'],
  m: ['.....', '.....', '##.#.', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '.....', '.....'],
  b: ['#....', '#....', '####.', '#...#', '#...#', '#...#', '####.', '.....', '.....'],
  u: ['.....', '.....', '#...#', '#...#', '#...#', '#..##', '.##.#', '.....', '.....'],
  r: ['.....', '.....', '#.##.', '##..#', '#....', '#....', '#....', '.....', '.....'],
  g: ['.....', '.....', '.####', '#...#', '#...#', '#...#', '.####', '....#', '.###.'],
  f: ['..##', '.#..', '####', '.#..', '.#..', '.#..', '.#..', '....', '....'],
  ' ': ['...', '...', '...', '...', '...', '...', '...', '...', '...'],
};
const wordmark = (text, ink, shade) => {
  const cols = [];
  [...text].forEach((ch, i) => {
    const gl = glyphs[ch];
    if (i) cols.push(null);
    for (let x = 0; x < gl[0].length; x++) cols.push(gl.map((r) => r[x]));
  });
  const w = cols.length + 1, h = 10;
  const grid = Array.from({ length: h }, () => Array(w).fill('.'));
  cols.forEach((col, x) => col && col.forEach((c, y) => { if (c === '#') { grid[y + 1][x + 1] = grid[y + 1][x + 1] === 'I' ? 'I' : 'S'; grid[y][x] = 'I'; } }));
  return pixelSvg(grid.map((r) => r.join('')), { I: ink, S: shade }, text);
};

writeFileSync(join(src, 'pixel-logo-48.svg'), pixelSvg(logo48(), logoPalette, 'Hamburg Hbf · Pixel logo'));
writeFileSync(join(src, 'pixel-gable-16.svg'), pixelSvg(gable16, gablePalette, 'Hamburg Hbf · Pixel gable'));
writeFileSync(join(src, 'pixel-day-32.svg'), pixelSvg(scene32(false), dayPalette, 'Hamburg Hbf · Pixel day'));
writeFileSync(join(src, 'pixel-night-32.svg'), pixelSvg(scene32(true), nightPalette, 'Hamburg Hbf · Pixel night'));

// ---------- rasterise ----------
const sizes = [16, 32, 48, 64, 180, 512];
const files = readdirSync(src).filter((f) => f.endsWith('.svg')).sort();
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');

const ico = (pngs) => {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, data }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o); head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.data)]);
};

const variants = [];
for (const file of files) {
  const name = file.replace(/\.svg$/, '');
  const svg = readFileSync(join(src, file), 'utf8');
  const pixel = name.startsWith('pixel');
  const native = pixel ? Number(svg.match(/viewBox="0 0 (\d+)/)[1]) : 0;
  mkdirSync(join(out, name), { recursive: true });
  writeFileSync(join(out, name, `${name}.svg`), svg);
  const pngs = {};
  for (const size of sizes) {
    // pixel art: draw at its native grid, then scale up nearest-neighbour so pixels stay square-edged
    const b64 = await page.evaluate(async ({ svg, size, native }) => {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      if (native) {
        const n = document.createElement('canvas');
        n.width = n.height = native;
        n.getContext('2d').drawImage(img, 0, 0, native, native);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(n, 0, 0, size, size);
      } else ctx.drawImage(img, 0, 0, size, size);
      return c.toDataURL('image/png').split(',')[1];
    }, { svg, size, native });
    pngs[size] = Buffer.from(b64, 'base64');
    writeFileSync(join(out, name, `${name}-${size}.png`), pngs[size]);
  }
  writeFileSync(join(out, name, 'favicon.ico'), ico([16, 32, 48].map((size) => ({ size, data: pngs[size] }))));
  variants.push({ name, svg });
}

// link-preview image (og:image): the 48 px logo at 12× on a 1200×630 card, its sky,
// horizon and pavement bands carried out to the edges so the scene reads as one panorama
const og = { w: 1200, h: 630, scale: 12 };
const ogB64 = await page.evaluate(async ({ svg, w, h, scale, bands }) => {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const n = document.createElement('canvas');
  n.width = n.height = 48;
  n.getContext('2d').drawImage(img, 0, 0, 48, 48);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const x0 = (w - 48 * scale) / 2, y0 = Math.round((h - 48 * scale) / 2);
  for (const [row, colour] of bands) { ctx.fillStyle = colour; ctx.fillRect(0, y0 + row * scale, w, h); }
  ctx.fillStyle = bands[0][1]; ctx.fillRect(0, 0, w, y0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(n, x0, y0, 48 * scale, 48 * scale);
  return c.toDataURL('image/png').split(',')[1];
}, {
  svg: readFileSync(join(src, 'pixel-logo-48.svg'), 'utf8'), ...og,
  bands: [[0, logoPalette.B], [24, logoPalette.b], [44, logoPalette.p], [45, logoPalette.P]],
});
await browser.close();

// ---------- app assets (served from public/) ----------
const pub = join(here, '..', '..', 'public');
for (const [name,svg] of Object.entries(harbor(pixelSvg))) writeFileSync(join(pub, name + ".svg"), svg);
writeFileSync(join(pub, 'logo.svg'), readFileSync(join(src, 'pixel-logo-48.svg')));
writeFileSync(join(pub, 'wordmark.svg'), wordmark('Hamburg Hbf', '#2b2426', '#d9b47a'));
const fav = join(out, 'pixel-day-32');
writeFileSync(join(pub, 'favicon.svg'), readFileSync(join(fav, 'pixel-day-32.svg')));
writeFileSync(join(pub, 'favicon.ico'), readFileSync(join(fav, 'favicon.ico')));
writeFileSync(join(pub, 'apple-touch-icon.png'), readFileSync(join(fav, 'pixel-day-32-180.png')));
writeFileSync(join(pub, 'og-image.png'), Buffer.from(ogB64, 'base64'));
console.log(`built ${variants.length} variants → ${out}`);
