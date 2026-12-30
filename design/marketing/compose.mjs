// Builds the README images and market tiles in ../../assets from the raw shots (shoot.mjs) and the
// HTML layouts here. Needs `node server.mjs` running.  PUPPETEER_DIR=... node compose.mjs [only]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { statSync } from 'node:fs';

const require = createRequire((process.env.PUPPETEER_DIR || process.cwd()) + '/');
const puppeteer = require('puppeteer-core');
const ASSETS = fileURLToPath(new URL('../../assets/', import.meta.url));
const BASE = 'http://127.0.0.1:4917/design/marketing/';
const PAD = 44;
const CROPS = {            // x, y, w, h in CSS px of the 1320x760 shot; dpr of the output
  hero: [0, 0, 1320, 760, 1.5],
  island: [236, 34, 760, 300, 2],
  collapsed: [236, 34, 1084, 100, 2],
  projects: [236, 34, 1084, 240, 2],
  menu: [236, 34, 780, 470, 2],
  settings: [700, 34, 620, 330, 2],
};
const jobs = [];
for (const [kind, [x, y, w, h, dpr]] of Object.entries(CROPS))
  for (const lang of ['en', 'zh']) for (const theme of ['light', 'dark']) {
    const q = new URLSearchParams({ src: `shots/${kind}-${lang}-${theme}.png`, x, y, w, h, full: 1320, theme });
    jobs.push({ out: `${kind}-${lang}${theme === 'dark' ? '-dark' : ''}.png`, url: `frame.html?${q}`, w: w + 2 * PAD, h: h + 2 * PAD, dpr, transparent: true });
  }
for (const theme of ['light', 'dark']) jobs.push({ out: `banner-${theme}.png`, url: `banner.html?theme=${theme}`, w: 1280, h: 420, dpr: 2, transparent: true });
for (const n of [1, 2, 3, 4]) jobs.push({ out: `store-${n}.png`, url: `market.html?n=${n}`, w: 1600, h: 1000, dpr: 1 });

const only = process.argv[2];
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
for (const j of jobs) {
  if (only && !j.out.startsWith(only)) continue;
  const page = await browser.newPage();
  await page.setViewport({ width: j.w, height: j.h, deviceScaleFactor: j.dpr });
  await page.goto(BASE + j.url, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 200));
  await page.screenshot({ path: ASSETS + j.out, omitBackground: !!j.transparent });
  console.log(j.out, Math.round(statSync(ASSETS + j.out).size / 1024) + ' KiB');
  await page.close();
}
await browser.close();
