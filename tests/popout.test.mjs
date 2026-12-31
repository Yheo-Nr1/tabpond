// Pop-out windows across Browser Web UI, Electron Desktop Shell (macOS & Windows),
// legacy pre-Electron shells, Windows browser discovery, and popped-out layout CSS.
// Run with `node --test tests/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { findBrowser } from '../codexhost/backend/browser-windows.mjs';
import { activate as activateBackend } from '../codexhost/backend/index.mjs';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('src/renderer.js', root), 'utf8');
const tabsCss = readFileSync(new URL('src/tabs.css', root), 'utf8');
const tabsWebCss = readFileSync(new URL('src/tabs-web.css', root), 'utf8');

function loadPure(web = {}) {
  const store = new Map();
  const sandbox = {
    window: {}, location: { href: 'http://127.0.0.1:4400/' }, URL,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  };
  return vm.runInNewContext(source, sandbox)(null, { test: true, web });
}

const m = loadPure();
const plain = v => JSON.parse(JSON.stringify(v));

// Minimal DOM harness for full installTabs() Web-mode pop-out & windowMode tests.
function createWebEnv({
  href = 'http://127.0.0.1:4400/',
  desktopShell = false,
  nativeOpenSession = null,
  backendInvoke = async () => null,
  windowOpen = () => ({ closed: false, focus() {}, opener: {} }),
  initialTabs = [],
  activeSession = null,
  lang = 'en',
} = {}) {
  const store = new Map();
  if (initialTabs.length) store.set('ruoyu-horizontal-tabs:v1', JSON.stringify(initialTabs));
  const sessionStore = new Map();
  const winListeners = new Map();
  const docListeners = new Map();

  function addListener(map, type, fn, opts) {
    const signal = typeof opts === 'object' ? opts?.signal : undefined;
    if (signal?.aborted) return;
    if (!map.has(type)) map.set(type, new Set());
    map.get(type).add(fn);
    signal?.addEventListener('abort', () => map.get(type)?.delete(fn), { once: true });
  }
  function removeListener(map, type, fn) { map.get(type)?.delete(fn); }

  function matchSimple(el, sel) {
    let s = sel.trim();
    if (!s) return false;
    const attrRe = /\[([^\]=^$*]+)(?:(\^=|=)["']?([^"'\]]*)["']?)?\]/g;
    const attrs = [];
    s = s.replace(attrRe, (_, name, op, val) => { attrs.push([name.trim(), op || '', val ?? '']); return ''; });
    for (const [name, op, val] of attrs) {
      if (name === 'hidden') { if (!el.hidden) return false; continue; }
      if (!el.hasAttribute(name)) return false;
      const got = el.getAttribute(name) ?? '';
      if (op === '=' && got !== val) return false;
      if (op === '^=' && !got.startsWith(val)) return false;
    }
    const tagM = s.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
    if (tagM) { if (el.tagName !== tagM[1].toUpperCase()) return false; s = s.slice(tagM[0].length); }
    const idM = s.match(/#([\w-]+)/);
    if (idM) { if (el.id !== idM[1]) return false; s = s.replace(idM[0], ''); }
    for (const cm of s.matchAll(/\.([\w-]+)/g)) if (!el.classList.contains(cm[1])) return false;
    return true;
  }

  function matchSelector(el, sel) {
    return sel.split(',').some(branch => {
      const tokens = branch.trim().split(/\s+/).filter(Boolean);
      if (!tokens.length || !matchSimple(el, tokens[tokens.length - 1])) return false;
      let node = el.parentElement;
      for (let i = tokens.length - 2; i >= 0; i--) {
        let ok = false;
        while (node) {
          if (matchSimple(node, tokens[i])) { ok = true; node = node.parentElement; break; }
          node = node.parentElement;
        }
        if (!ok) return false;
      }
      return true;
    });
  }

  function makeEl(tag) {
    const attrs = new Map();
    const classes = new Set();
    const listeners = new Map();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      parentElement: null,
      children,
      childNodes: children,
      style: { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } },
      dataset: new Proxy({}, {
        get(_, k) { return attrs.get('data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase())); },
        set(_, k, v) { attrs.set('data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase()), String(v)); return true; },
        deleteProperty(_, k) { attrs.delete('data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase())); return true; },
      }),
      get id() { return attrs.get('id') || ''; },
      set id(v) { attrs.set('id', String(v)); },
      get className() { return [...classes].join(' '); },
      set className(v) { classes.clear(); for (const c of String(v).split(/\s+/).filter(Boolean)) classes.add(c); },
      classList: {
        add(...cs) { for (const c of cs) classes.add(c); },
        remove(...cs) { for (const c of cs) classes.delete(c); },
        contains(c) { return classes.has(c); },
        toggle(c, force) { const on = force === undefined ? !classes.has(c) : !!force; on ? classes.add(c) : classes.delete(c); return on; },
      },
      hidden: false,
      disabled: false,
      tabIndex: 0,
      title: '',
      type: '',
      _text: '',
      get textContent() { return children.length ? children.map(c => c.textContent || '').join('') : this._text; },
      set textContent(v) { children.length = 0; this._text = String(v ?? ''); },
      set innerHTML(v) { children.length = 0; this._text = ''; this._html = String(v); },
      insertAdjacentHTML() {},
      get isConnected() { let p = el; while (p) { if (p === doc.documentElement) return true; p = p.parentElement; } return false; },
      get firstChild() { return children[0] || null; },
      get firstElementChild() { return children[0] || null; },
      get nextSibling() { const a = el.parentElement?.children; const i = a ? a.indexOf(el) : -1; return i >= 0 ? a[i + 1] || null : null; },
      get nextElementSibling() { return el.nextSibling; },
      get previousElementSibling() { const a = el.parentElement?.children; const i = a ? a.indexOf(el) : -1; return i > 0 ? a[i - 1] : null; },
      setAttribute(k, v) { if (k === 'class') el.className = v; else attrs.set(k, String(v)); },
      getAttribute(k) { return k === 'class' ? el.className : (attrs.get(k) ?? null); },
      hasAttribute(k) { return k === 'class' ? classes.size > 0 : attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      append(...nodes) {
        for (const n of nodes) {
          if (!n || typeof n === 'string') continue;
          if (n.parentElement) n.parentElement.removeChild(n);
          n.parentElement = el;
          children.push(n);
        }
      },
      insertBefore(node, ref) {
        if (node.parentElement) node.parentElement.removeChild(node);
        node.parentElement = el;
        if (!ref) { children.push(node); return node; }
        const i = children.indexOf(ref);
        if (i < 0) throw new Error('NotFoundError');
        children.splice(i, 0, node);
        return node;
      },
      removeChild(node) {
        const i = children.indexOf(node);
        if (i >= 0) { children.splice(i, 1); node.parentElement = null; }
        return node;
      },
      remove() { el.parentElement?.removeChild(el); },
      replaceChildren(...nodes) { for (const c of [...children]) el.removeChild(c); el.append(...nodes); },
      addEventListener(type, fn, opts) { addListener(listeners, type, fn, opts); },
      removeEventListener(type, fn) { removeListener(listeners, type, fn); },
      dispatchEvent(ev) {
        ev.target ??= el;
        ev.currentTarget = el;
        ev.preventDefault ??= () => { ev.defaultPrevented = true; };
        ev.stopPropagation ??= () => { ev._stopped = true; };
        for (const fn of [...(listeners.get(ev.type) || [])]) fn(ev);
        if (ev.bubbles && !ev._stopped && el.parentElement) el.parentElement.dispatchEvent(ev);
        return !ev.defaultPrevented;
      },
      click() { el.dispatchEvent({ type: 'click', bubbles: true, detail: 1 }); },
      focus() { doc.activeElement = el; },
      blur() { if (doc.activeElement === el) doc.activeElement = doc.body; },
      closest(sel) { let n = el; while (n) { if (matchSelector(n, sel)) return n; n = n.parentElement; } return null; },
      matches(sel) { return matchSelector(el, sel); },
      querySelectorAll(sel) {
        const out = [];
        const walk = node => {
          for (const c of node.children) {
            if (matchSelector(c, sel)) out.push(c);
            walk(c);
          }
        };
        walk(el);
        return out;
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
      contains(other) { let n = other; while (n) { if (n === el) return true; n = n.parentElement; } return false; },
      getBoundingClientRect() { return { left: 0, top: 0, right: 800, bottom: 40, width: 800, height: 40 }; },
      getClientRects() { return [el.getBoundingClientRect()]; },
      scrollIntoView() {},
      setPointerCapture() {},
      releasePointerCapture() {},
      offsetWidth: 180,
      offsetHeight: 120,
      scrollWidth: 400,
      clientWidth: 800,
      scrollLeft: 0,
    };
    return el;
  }

  const html = makeEl('html');
  html.setAttribute('lang', lang);
  const head = makeEl('head');
  const body = makeEl('body');
  html.append(head, body);

  // Build minimal CodexHost Web app structure: [data-cx-region="app"] > [data-cx-region="conversation"] > header + corner
  const app = makeEl('div');
  app.setAttribute('data-cx-region', 'app');
  const conv = makeEl('div');
  conv.setAttribute('data-cx-region', 'conversation');
  const header = makeEl('header');
  const utilities = makeEl('div');
  const utilSlot = makeEl('div');
  utilSlot.setAttribute('data-slot', 'conversation.session.header.utilities');
  utilities.append(utilSlot);
  const corner = makeEl('div');
  corner.setAttribute('data-conversation-header-corner', '');
  header.append(utilities, corner);
  conv.append(header);
  app.append(conv);
  body.append(app);

  const doc = {
    documentElement: html,
    head,
    body,
    activeElement: body,
    baseURI: href,
    createElement: makeEl,
    querySelector: sel => html.querySelector(sel),
    querySelectorAll: sel => html.querySelectorAll(sel),
    getElementById: id => html.querySelector('#' + id),
    addEventListener: (t, fn, o) => addListener(docListeners, t, fn, o),
    removeEventListener: (t, fn) => removeListener(docListeners, t, fn),
  };

  let closed = false;
  const openCalls = [];
  const parsedUrl = new URL(href);
  const location = { href: parsedUrl.href, origin: parsedUrl.origin, pathname: parsedUrl.pathname, search: parsedUrl.search, hash: parsedUrl.hash };
  const win = {
    document: doc,
    location,
    innerWidth: 1200,
    innerHeight: 800,
    screenX: 100,
    screenY: 100,
    screen: { availLeft: 0, availTop: 0, availWidth: 1440, availHeight: 900 },
    navigator: { language: lang, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
    localStorage: {
      getItem: k => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    },
    sessionStorage: {
      getItem: k => sessionStore.get(k) ?? null,
      setItem: (k, v) => sessionStore.set(k, String(v)),
    },
    open(...args) {
      openCalls.push(args);
      return windowOpen(...args);
    },
    close() { closed = true; },
    focus() {},
    addEventListener: (t, fn, o) => addListener(winListeners, t, fn, o),
    removeEventListener: (t, fn) => removeListener(winListeners, t, fn),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({ direction: 'ltr', colorScheme: 'light', backgroundColor: 'rgb(255, 255, 255)', color: 'rgb(0, 0, 0)', columnGap: '4px', marginInlineEnd: '0px', translate: 'none' }),
    requestAnimationFrame: fn => { fn(); return 1; },
    cancelAnimationFrame() {},
    performance: { now: () => Date.now() },
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval() {},
    MutationObserver: class { observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    AbortController,
    URL,
    URLSearchParams,
    MouseEvent: class { constructor(t, init) { this.type = t; Object.assign(this, init); } },
    KeyboardEvent: class { constructor(t, init) { this.type = t; Object.assign(this, init); } },
  };
  if (desktopShell) win.__CODEXHOST_DESKTOP_SHELL__ = true;
  if (nativeOpenSession) win.__codexhostWindows = { openSession: nativeOpenSession };

  const abortCtrl = new AbortController();
  const storageWrites = [];
  const backendCalls = [];
  const marks = new Set();
  const web = {
    signal: abortCtrl.signal,
    dom: {
      mount(parent) {
        const container = makeEl('div');
        parent.append(container);
        return { container, dispose() { container.remove(); } };
      },
      mark(el, name) { el.setAttribute('data-cx-ext-chatgpt-codex-tabs-' + name, ''); marks.add(name); },
      unmark(el, name) { el.removeAttribute('data-cx-ext-chatgpt-codex-tabs-' + name); marks.delete(name); },
    },
    storage: {
      async get() { return {}; },
      async set(vals) { storageWrites.push(vals); return vals; },
      onChange() { return () => {}; },
    },
    backend: {
      async invoke(method, params) {
        backendCalls.push({ method, params });
        return backendInvoke(method, params);
      },
    },
    session: {
      getActive: () => activeSession,
      onChange: () => () => {},
    },
    threads: { watchTree: () => () => {} },
    navigate: { openThread: async () => {} },
    harnesses: { getIconUrl: () => null },
  };

  const sandbox = { ...win, window: win, globalThis: win };
  const install = vm.runInNewContext(source, sandbox);
  const dispose = install(() => {}, { web });
  return {
    win, doc, web, dispose,
    get closed() { return closed; },
    openCalls, storageWrites, backendCalls, marks,
    tabIds: () => doc.querySelectorAll('#ruoyu-chat-tabs .rt-item').map(el => el.dataset.id),
    notice: () => doc.getElementById('ruoyu-chat-tabs-notice'),
  };
}

const flush = () => new Promise(r => setTimeout(r, 30));

// ---- Pure helper tests ----

test('resolvePopoutKind selects native Electron shell before browser or legacy backend', () => {
  // Desktop app (non-web)
  assert.equal(m.resolvePopoutKind({ isWeb: false, hasElectronBridge: true, hasNativeOpenSession: false, isDesktopShell: false, shellBackendAvailable: false }), 'app');
  assert.equal(m.resolvePopoutKind({ isWeb: false, hasElectronBridge: false, hasNativeOpenSession: false, isDesktopShell: false, shellBackendAvailable: false }), '');
  // Electron desktop shell (macOS / Windows / Linux) — wins even without backend
  assert.equal(m.resolvePopoutKind({ isWeb: true, hasElectronBridge: false, hasNativeOpenSession: true, isDesktopShell: true, shellBackendAvailable: false }), 'native');
  // Browser Web UI
  assert.equal(m.resolvePopoutKind({ isWeb: true, hasElectronBridge: false, hasNativeOpenSession: false, isDesktopShell: false, shellBackendAvailable: false }), 'browser');
  // Legacy pre-Electron desktop shell — uses backend only when available
  assert.equal(m.resolvePopoutKind({ isWeb: true, hasElectronBridge: false, hasNativeOpenSession: false, isDesktopShell: true, shellBackendAvailable: false }), '');
  assert.equal(m.resolvePopoutKind({ isWeb: true, hasElectronBridge: false, hasNativeOpenSession: false, isDesktopShell: true, shellBackendAvailable: true }), 'shell');
});

test('sessionRoute and popupHref format popped-out URLs cleanly across root and subpath origins', () => {
  assert.equal(m.sessionRoute('abc-123'), '/?session=abc-123&cxTabsWindow=1');
  assert.equal(m.sessionRoute('web-remote:host1:t-9'), '/?session=web-remote%3Ahost1%3At-9&cxTabsWindow=1');
  assert.equal(m.popupHref('abc-123', 'http://127.0.0.1:4400/?foo=1#bar'), 'http://127.0.0.1:4400/?session=abc-123&cxTabsWindow=1');
  assert.equal(m.popupHref('abc-123', 'https://example.com/codexhost?old=1'), 'https://example.com/codexhost?session=abc-123&cxTabsWindow=1');
});

test('clampPopoutFrame keeps windows inside available screen bounds', () => {
  assert.deepEqual(
    plain(m.clampPopoutFrame({ x: 1300, y: 800, w: 800, h: 600 }, { left: 0, top: 0, width: 1440, height: 900 })),
    { x: 640, y: 300, w: 800, h: 600 },
  );
  assert.deepEqual(
    plain(m.clampPopoutFrame({ x: -100, y: -50, w: 800, h: 600 }, { left: 0, top: 25, width: 1440, height: 875 })),
    { x: 0, y: 25, w: 800, h: 600 },
  );
});

// ---- Browser Web UI tests ----

test('browser pop-out opens popup URL and closes tab on success', async () => {
  const env = createWebEnv({
    initialTabs: [{ id: 't1', title: 'Alpha' }, { id: 't2', title: 'Beta' }],
    activeSession: { id: 't1', title: 'Alpha', isBlank: false },
  });
  try {
    const item = env.doc.querySelector('#ruoyu-chat-tabs .rt-item[data-id="t1"]');
    item.dispatchEvent({ type: 'contextmenu', bubbles: true, clientX: 20, clientY: 20 });
    const btn = env.doc.querySelectorAll('#ruoyu-chat-tabs-menu button').find(b => b.textContent === 'Open in new window');
    assert.ok(btn && !btn.disabled, 'Open in new window menu item is enabled');
    btn.click();
    await flush();
    assert.equal(env.openCalls.length, 1);
    assert.equal(env.openCalls[0][0], 'http://127.0.0.1:4400/?session=t1&cxTabsWindow=1');
    assert.deepEqual(env.tabIds(), ['t2']);
    assert.equal(env.notice().hidden, true);
  } finally { env.dispose(); }
});

test('browser pop-out blocked by popup blocker keeps tab and shows notice instead of failing silently', async () => {
  const env = createWebEnv({
    initialTabs: [{ id: 't1', title: 'Alpha' }, { id: 't2', title: 'Beta' }],
    activeSession: { id: 't1', title: 'Alpha', isBlank: false },
    windowOpen: () => null,
  });
  try {
    const item = env.doc.querySelector('#ruoyu-chat-tabs .rt-item[data-id="t1"]');
    item.dispatchEvent({ type: 'contextmenu', bubbles: true, clientX: 20, clientY: 20 });
    const btn = env.doc.querySelectorAll('#ruoyu-chat-tabs-menu button').find(b => b.textContent === 'Open in new window');
    btn.click();
    await flush();
    assert.deepEqual(env.tabIds(), ['t1', 't2'], 'tab must not disappear when popup is blocked');
    assert.equal(env.notice().hidden, false, 'user must see a notice when popup is blocked');
    assert.match(env.notice().textContent, /Popup blocked/);
  } finally { env.dispose(); }
});

test('browser popped-out window Move back writes returnTab and calls window.close without waking desktop backend', async () => {
  const env = createWebEnv({
    href: 'http://127.0.0.1:4400/?session=t1&cxTabsWindow=1',
    desktopShell: false,
    activeSession: { id: 't1', title: 'Alpha', isBlank: false },
  });
  try {
    assert.ok(env.marks.has('window'));
    const back = env.doc.getElementById('ruoyu-chat-tabs-back');
    assert.ok(back);
    back.click();
    await flush();
    assert.equal(env.storageWrites.length, 1);
    assert.equal(env.storageWrites[0].returnTab.id, 't1');
    assert.equal(env.backendCalls.length, 0, 'browser popup must not call desktop backend windows/return');
    assert.equal(env.closed, true);
  } finally { env.dispose(); }
});

// ---- Electron Desktop Shell tests (macOS & Windows) ----

test('Electron desktop shell prefers native __codexhostWindows.openSession over backend windows/open', async () => {
  const nativeCalls = [];
  const env = createWebEnv({
    desktopShell: true,
    nativeOpenSession: async (route, title) => { nativeCalls.push({ route, title }); return 'session-1'; },
    initialTabs: [{ id: 't1', title: 'Alpha' }, { id: 't2', title: 'Beta' }],
    activeSession: { id: 't1', title: 'Alpha', isBlank: false },
  });
  try {
    await flush();
    // Should not even need to probe backend windows/status when native openSession is present.
    assert.equal(env.backendCalls.length, 0);
    const item = env.doc.querySelector('#ruoyu-chat-tabs .rt-item[data-id="t1"]');
    item.dispatchEvent({ type: 'contextmenu', bubbles: true, clientX: 20, clientY: 20 });
    const btn = env.doc.querySelectorAll('#ruoyu-chat-tabs-menu button').find(b => b.textContent === 'Open in new window');
    assert.ok(btn && !btn.disabled);
    btn.click();
    await flush();
    assert.deepEqual(nativeCalls, [{ route: '/?session=t1&cxTabsWindow=1', title: 'Alpha' }]);
    assert.equal(env.backendCalls.length, 0);
    assert.deepEqual(env.tabIds(), ['t2']);
  } finally { env.dispose(); }
});

test('Electron desktop shell native openSession error keeps tab and displays error notice', async () => {
  const env = createWebEnv({
    desktopShell: true,
    nativeOpenSession: async () => { throw new Error('Cannot open more than 8 separate session windows at once'); },
    initialTabs: [{ id: 't1', title: 'Alpha' }, { id: 't2', title: 'Beta' }],
    activeSession: { id: 't1', title: 'Alpha', isBlank: false },
  });
  try {
    const item = env.doc.querySelector('#ruoyu-chat-tabs .rt-item[data-id="t1"]');
    item.dispatchEvent({ type: 'contextmenu', bubbles: true, clientX: 20, clientY: 20 });
    const btn = env.doc.querySelectorAll('#ruoyu-chat-tabs-menu button').find(b => b.textContent === 'Open in new window');
    btn.click();
    await flush();
    assert.deepEqual(env.tabIds(), ['t1', 't2'], 'tab stays open on native error');
    assert.equal(env.notice().hidden, false);
    assert.match(env.notice().textContent, /Couldn’t open a new window/);
    assert.match(env.notice().textContent, /8 separate session windows/);
  } finally { env.dispose(); }
});

test('Electron session window Move back invokes native windows/return and closes itself even if backend fails', async () => {
  const env = createWebEnv({
    href: 'http://127.0.0.1:4400/?session=t1&cxTabsWindow=1',
    desktopShell: true,
    nativeOpenSession: async () => 'session-2',
    backendInvoke: async () => { throw new Error('backend unavailable'); },
    activeSession: { id: 't1', title: 'Alpha', isBlank: false },
  });
  try {
    const back = env.doc.getElementById('ruoyu-chat-tabs-back');
    back.click();
    await flush();
    assert.equal(env.storageWrites.length, 1);
    assert.equal(env.storageWrites[0].returnTab.id, 't1');
    assert.equal(env.backendCalls.length, 1);
    assert.deepEqual(plain(env.backendCalls[0]), {
      method: 'windows/return',
      params: { native: true, origin: 'http://127.0.0.1:4400', threadId: 't1' },
    });
    assert.equal(env.closed, true, 'Electron session window still closes itself via window.close()');
  } finally { env.dispose(); }
});

// ---- Legacy pre-Electron desktop shell tests ----

test('legacy desktop shell falls back to backend windows/open and keeps tab + shows notice on failure', async () => {
  let failOpen = true;
  const env = createWebEnv({
    desktopShell: true,
    nativeOpenSession: null,
    backendInvoke: async (method) => {
      if (method === 'windows/status') return { available: true };
      if (method === 'windows/open') return failOpen ? { ok: false } : { ok: true };
      return null;
    },
    initialTabs: [{ id: 't1', title: 'Alpha' }, { id: 't2', title: 'Beta' }],
    activeSession: { id: 't1', title: 'Alpha', isBlank: false },
  });
  try {
    await flush();
    const openMenuAndClick = () => {
      const item = env.doc.querySelector('#ruoyu-chat-tabs .rt-item[data-id="t1"]');
      item.dispatchEvent({ type: 'contextmenu', bubbles: true, clientX: 20, clientY: 20 });
      const btn = env.doc.querySelectorAll('#ruoyu-chat-tabs-menu button').find(b => b.textContent === 'Open in new window');
      assert.ok(btn && !btn.disabled);
      btn.click();
    };
    openMenuAndClick();
    await flush();
    assert.deepEqual(env.tabIds(), ['t1', 't2'], 'tab kept when legacy backend fails');
    assert.equal(env.notice().hidden, false);

    failOpen = false;
    openMenuAndClick();
    await flush();
    assert.deepEqual(env.tabIds(), ['t2'], 'tab closed once legacy backend succeeds');
  } finally { env.dispose(); }
});

// ---- Windows browser discovery & backend handler tests ----

test('findBrowser locates Edge or Chrome on Windows even when ProgramFiles env vars are stripped', () => {
  // Simulates CodexHost backend worker's stripped env allowlist (no ProgramFiles / ProgramFiles(x86))
  const strippedEnv = { SystemRoot: 'C:\\Windows', LOCALAPPDATA: 'C:\\Users\\alice\\AppData\\Local', PATH: 'C:\\Windows\\system32' };
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  assert.equal(findBrowser(strippedEnv, f => f === edgePath), edgePath);

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  assert.equal(findBrowser(strippedEnv, f => f === chromePath), chromePath);

  // Non-C SystemRoot drive
  const dEdge = 'D:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  assert.equal(findBrowser({ SystemRoot: 'D:\\Windows' }, f => f === dEdge), dEdge);

  // Custom install on PATH
  const customChrome = 'E:\\Tools\\Chrome\\chrome.exe';
  assert.equal(findBrowser({ SystemRoot: 'C:\\Windows', PATH: 'C:\\Windows;E:\\Tools\\Chrome' }, f => f === customChrome), customChrome);

  assert.equal(findBrowser(strippedEnv, () => false), null);
});

test('backend windows/return with native:true raises local main window via ctx.windows.showHost and skips remote origins', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cx-tabs-backend-'));
  try {
    const dataDir = path.join(dir, 'host-extension-data', 'chatgpt-codex-tabs');
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dir, 'web-service-ready.json'), JSON.stringify({
      loginUrl: 'http://127.0.0.1:4400/?token=secret',
    }));
    const handlers = new Map();
    const shownRoutes = [];
    const dispose = activateBackend({
      dataDir,
      extensionDir: dir,
      handle: (name, fn) => handlers.set(name, fn),
      windows: { showHost: async route => { shownRoutes.push(route); } },
    });
    try {
      const ret = handlers.get('windows/return');
      const localRes = await ret({ native: true, origin: 'http://127.0.0.1:4400', threadId: 't-123' });
      assert.deepEqual(localRes, { ok: true, closed: false });
      assert.deepEqual(shownRoutes, ['/?session=t-123']);

      const remoteRes = await ret({ native: true, origin: 'https://remote.example.com', threadId: 't-456' });
      assert.deepEqual(remoteRes, { ok: true, closed: false });
      assert.deepEqual(shownRoutes, ['/?session=t-123'], 'remote Host-Switched session must not bounce main window back home');
    } finally { dispose(); }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---- CSS coverage tests ----

test('CSS fixes CodexHost display:contents center-column grid span, macOS traffic lights, Windows titlebar, and error notice', () => {
  assert.match(tabsWebCss, /\[data-cx-ext-chatgpt-codex-tabs-window\]\s+\[data-cx-region="app"\]\s+\[data-layout-center-col\]\{grid-column:1\/span 2!important\}/);
  assert.match(tabsWebCss, /\[data-cx-ext-chatgpt-codex-tabs-window\]\s+\[data-cx-region="app"\]>\[data-side="sidebar"\]/);
  assert.match(tabsWebCss, /\[data-cx-ext-chatgpt-codex-tabs-window\]\s+\[data-cx-region="app"\]\s+\[data-shell-leading\]/);
  assert.match(tabsWebCss, /--dsh-frame-leading-clearance:calc\(var\(--dsh-mac-lights-end,76px\) \+ 20px\)/);
  assert.match(tabsWebCss, /top:calc\(var\(--dsh-windows-titlebar-height,0px\) \+ 9px\)/);
  assert.match(tabsCss, /#ruoyu-chat-tabs-notice\{/);
  assert.match(tabsWebCss, /#ruoyu-chat-tabs-notice\{/);
});
