// Takes the raw screenshots in shots/ from mock.html (the real tab bar in a mock CodexHost).
// Needs `node server.mjs` running and puppeteer-core installed somewhere:
//   PUPPETEER_DIR=/path/with/node_modules node shoot.mjs [only-this-name]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire((process.env.PUPPETEER_DIR || process.cwd()) + '/');
const puppeteer = require('puppeteer-core');
const OUT = fileURLToPath(new URL('shots/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4917/design/marketing/mock.html';
const W = 1320, H = 760;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Each shot: scene, then steps run in the page through puppeteer.
const SHOTS = [];
for (const lang of ['en', 'zh']) for (const theme of ['light', 'dark']) {
  SHOTS.push({ name: `hero-${lang}-${theme}`, q: { scene: 'hero', lang, theme }, steps: [] });
  SHOTS.push({ name: `island-${lang}-${theme}`, q: { scene: 'hero', lang, theme }, steps: [clickSel('#ruoyu-chat-tabs .rt-stash')] });
  SHOTS.push({ name: `collapsed-${lang}-${theme}`, q: { scene: 'collapsed', lang, theme }, steps: [] });
  SHOTS.push({ name: `projects-${lang}-${theme}`, q: { scene: 'projects', lang, theme }, steps: [rightClickProject(1)] });
  SHOTS.push({ name: `menu-${lang}-${theme}`, q: { scene: 'menu', lang, theme }, steps: [rightClickTab('t2'), hoverMenuItem(-2)] });
  SHOTS.push({ name: `settings-${lang}-${theme}`, q: { scene: 'settings', lang, theme }, steps: [clickSel('#ruoyu-chat-tabs .rt-settings')] });
}

function clickSel(sel) {
  return async page => { const el = await page.waitForSelector(sel, { visible: true }); const b = await el.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
}
function rightClickProject(i) {
  return async page => {
    const heads = await page.$$('#ruoyu-chat-tabs .rt-proj-head');
    const b = await heads[i].boundingBox();
    await page.mouse.click(b.x + 12, b.y + b.height - 3, { button: 'right' });
  };
}
function rightClickTab(id) {
  return async page => {
    const el = await page.waitForSelector(`#ruoyu-chat-tabs .rt-item[data-id="${id}"]`, { visible: true });
    const b = await el.boundingBox();
    await page.mouse.click(b.x + 24, b.y + b.height - 3, { button: 'right' });
  };
}
// Hover Thread options… in the tab menu (fallback: the item counted from the end).
function hoverMenuItem(fromEnd) {
  return async page => {
    await sleep(300);
    const items = await page.$$('#ruoyu-chat-tabs-menu button:not([hidden])');
    let target = items.at(fromEnd);
    // Thread options… is the item whose label has an ellipsis.
    for (const it of items) if ((await it.evaluate(n => n.textContent)).includes('…')) target = it;
    const b = await target.boundingBox();
    await page.mouse.move(b.x + 20, b.y + b.height / 2, { steps: 4 });
  };
}

const only = process.argv[2];
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
for (const s of SHOTS) {
  if (only && !s.name.startsWith(only)) continue;
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: s.q.theme }]);
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
  page.on('pageerror', e => console.error(s.name, e.message));
  await page.goto(BASE + '?' + new URLSearchParams(s.q), { waitUntil: 'networkidle0' });
  await page.waitForSelector('#ruoyu-chat-tabs .rt-item', { visible: true });
  await sleep(500);
  for (const step of s.steps) { await step(page); await sleep(450); }
  await page.mouse.move(W - 5, H - 5).catch(() => {});
  if (s.name.startsWith('menu')) await hoverMenuItem(-2)(page);
  await sleep(500);
  await page.screenshot({ path: OUT + s.name + '.png' });
  console.log('shot', s.name);
  await page.close();
}
await browser.close();
