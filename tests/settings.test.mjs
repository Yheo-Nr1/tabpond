// Settings panel, preferences parsing, and Row 1 project grouping: run with `node --test tests/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('src/renderer.js', root), 'utf8');
function load(web = {}) {
  const store = new Map();
  const sandbox = {
    window: {}, location: { href: 'http://127.0.0.1/' }, URL,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  };
  return vm.runInNewContext(source, sandbox)(null, { test: true, web });
}
const plain = v => JSON.parse(JSON.stringify(v));
const eq = (actual, expected, msg) => assert.deepEqual(plain(actual), plain(expected), msg);
const m = load();
const L = edges => new Map(Object.entries(edges));
const T = (...items) => items.map(x => (typeof x === 'string' ? { id: x, title: x.toUpperCase() } : x));
const ids = list => list.map(x => x.id);

test('parsePrefs returns defaults on missing or malformed input and validates every field', () => {
  const defaults = {
    groupByProject: false,
    showAgentIcons: true,
    shortcuts: true,
    dragToPopout: true,
    language: 'auto',
  };
  eq(m.DEFAULT_PREFS, defaults);
  eq(m.parsePrefs(null), defaults);
  eq(m.parsePrefs(''), defaults);
  eq(m.parsePrefs('{bad json'), defaults);
  eq(m.parsePrefs('[]'), defaults);
  eq(m.parsePrefs('"hello"'), defaults);
  eq(m.parsePrefs('42'), defaults);
  // Valid partial overrides merge onto defaults; invalid field types fall back individually.
  eq(m.parsePrefs(JSON.stringify({
    groupByProject: true,
    showAgentIcons: 'no',
    shortcuts: false,
    dragToPopout: 0,
    language: 'zh-CN',
    unknown: 123,
  })), {
    groupByProject: true,
    showAgentIcons: true,
    shortcuts: false,
    dragToPopout: true,
    language: 'zh-CN',
  });
  // Unsupported language code falls back to 'auto'.
  eq(m.parsePrefs(JSON.stringify({ language: 'xx-YY' })).language, 'auto');
  eq(m.parsePrefs(JSON.stringify({ language: 'ja' })).language, 'ja');
  eq(m.parsePrefs(JSON.stringify({ language: 'auto' })).language, 'auto');
});

test('pickLang follows app language on auto and overrides when a valid language is chosen', () => {
  assert.equal(m.pickLang('en-US', 'auto'), 'en');
  assert.equal(m.pickLang('zh-CN', 'auto'), 'zh-CN');
  assert.equal(m.pickLang('zh-TW', 'auto'), 'zh-TW');
  assert.equal(m.pickLang('zh-Hant-HK', 'auto'), 'zh-TW');
  assert.equal(m.pickLang('pt-BR', 'auto'), 'pt');
  assert.equal(m.pickLang('pt-PT', 'auto'), 'pt-PT');
  assert.equal(m.pickLang('ja-JP', 'auto'), 'ja');
  assert.equal(m.pickLang('sv-SE', 'auto'), 'en');
  // Explicit override wins over app language.
  assert.equal(m.pickLang('en-US', 'zh-CN'), 'zh-CN');
  assert.equal(m.pickLang('zh-CN', 'en'), 'en');
  assert.equal(m.pickLang('zh-CN', 'ja'), 'ja');
  // Unknown preference falls back to app language.
  assert.equal(m.pickLang('fr-FR', 'invalid'), 'fr');
});

test('restoreCollapsedProjects keeps valid boolean entries and ignores bad data', () => {
  eq(m.restoreCollapsedProjects(null), {});
  eq(m.restoreCollapsedProjects('not json'), {});
  eq(m.restoreCollapsedProjects('["a"]'), {});
  eq(m.restoreCollapsedProjects(JSON.stringify({
    '/work/app': true,
    '/work/lib': false,
    '': true,
    bad: 'yes',
    ['x'.repeat(301)]: true,
  })), { '/work/app': true, '/work/lib': false });
});

test('normalizeProject derives names from paths and filters non-project sidebar sections', () => {
  eq(m.normalizeProject('/Users/alice/code/my-app/', ''), { key: '/Users/alice/code/my-app', name: 'my-app' });
  eq(m.normalizeProject('C:\\dev\\repo\\', ''), { key: 'C:\\dev\\repo', name: 'repo' });
  eq(m.normalizeProject('ws-1', 'Alpha'), { key: 'ws-1', name: 'Alpha' });
  eq(m.normalizeProject('', '  Beta  Project  '), { key: 'beta project', name: 'Beta Project' });
  assert.equal(m.normalizeProject('/', ''), null);
  assert.equal(m.normalizeProject('', ''), null);
  for (const ignored of ['Recent', 'Pinned', 'Threads', 'Group Chats', 'Archived', '最近', '置顶', '群聊']) {
    assert.equal(m.normalizeProject('', ignored), null, ignored);
  }
});

test('projectFromProps reads cwd/workspace/project from fiber props and enforces expectedId on page walks', () => {
  eq(m.projectFromProps({ cwd: '/Users/yry/alpha' }), { key: '/Users/yry/alpha', name: 'alpha' });
  eq(m.projectFromProps({ workspace: { id: 'w1', name: 'Codex Tabs', path: '/repo/tabs' } }),
    { key: '/repo/tabs', name: 'Codex Tabs' });
  eq(m.projectFromProps({ thread: { id: 't1', workspaceRoot: '/repo/one' } }, 't1'),
    { key: '/repo/one', name: 'one' });
  // Mismatched thread id is rejected when expectedId is provided (page-level fiber walk).
  assert.equal(m.projectFromProps({ thread: { id: 'other', workspaceRoot: '/repo/other' } }, 't1'), null);
  // Explicit workspace context providers (no thread id) still work on page-level walks.
  eq(m.projectFromProps({ activeWorkspace: { path: '/repo/active', name: 'Active' } }, 't1'),
    { key: '/repo/active', name: 'Active' });
  assert.equal(m.projectFromProps({ title: 'Random Heading' }, 't1'), null);
});

test('groupHeadsByProject arranges Row 1 in first-seen project order without mutating tabs', () => {
  const lineage = L({ a1: 'a', d1: 'd' });
  const tabs = m.arrange(T(
    { id: 'a', title: 'A', status: 'done' },
    { id: 'a1', title: 'A1', status: 'waiting' },
    { id: 'u1', title: 'Ungrouped' },
    { id: 'b', title: 'B', status: 'running' },
    { id: 'd', title: 'D' },
    { id: 'd1', title: 'D1', status: 'error' },
    { id: 'g', title: 'Room' },
    { id: 'group:r1', title: 'Group Chat' },
    { id: 'draft-1', title: '', draft: true },
    { id: 'c', title: 'C' },
  ), lineage);
  const snapshot = plain(tabs);
  const entries = m.shown(tabs, lineage, 'b', () => false);
  const heads = entries.filter(e => e.head);
  const projMap = new Map([
    ['a', { key: '/p/alpha', name: 'alpha' }],
    ['d', { key: '/p/alpha', name: 'alpha' }],
    ['b', { key: '/p/beta', name: 'beta' }],
    ['c', { key: '/p/beta', name: 'beta' }],
    // Even if a group chat or draft somehow appeared in the map, they must stay ungrouped.
    ['group:r1', { key: '/p/alpha', name: 'alpha' }],
    ['draft-1', { key: '/p/alpha', name: 'alpha' }],
  ]);
  const res = m.groupHeadsByProject(heads, tabs, id => projMap.get(id) || null, () => false, 'b', lineage);
  // Underlying tabs array is untouched.
  eq(tabs, snapshot);
  // Blocks follow first-seen order: [alpha: a, d], u1, [beta: b, c], g, group:r1, draft-1.
  eq(res.blocks.map(b => b.kind === 'project' ? `${b.name}:${ids(b.items).join(',')}` : b.entry.id),
    ['alpha:a,d', 'u1', 'beta:b,c', 'g', 'group:r1', 'draft-1']);
  // On-screen Row 1 order matches ⌘1–⌘9 targets.
  eq(ids(res.visibleHeads), ['a', 'd', 'u1', 'b', 'c', 'g', 'group:r1', 'draft-1']);
  assert.equal(m.shortcutTarget(res.visibleHeads, '1'), 'a');
  assert.equal(m.shortcutTarget(res.visibleHeads, '2'), 'd');
  assert.equal(m.shortcutTarget(res.visibleHeads, '3'), 'u1');
  assert.equal(m.shortcutTarget(res.visibleHeads, '4'), 'b');
  assert.equal(m.shortcutTarget(res.visibleHeads, '9'), 'draft-1');
});

test('collapsed project groups hide their tabs, show count and most urgent status including subthreads', () => {
  const lineage = L({ a1: 'a', d1: 'd' });
  const tabs = m.arrange(T(
    { id: 'a', title: 'A', status: 'done' },
    { id: 'a1', title: 'A1', status: 'waiting' },
    { id: 'd', title: 'D', status: 'running' },
    { id: 'd1', title: 'D1', status: 'error' },
    { id: 'b', title: 'B' },
  ), lineage);
  const entries = m.shown(tabs, lineage, 'a1', () => true);
  const heads = entries.filter(e => e.head);
  const projMap = new Map([
    ['a', { key: '/p/alpha', name: 'alpha' }],
    ['d', { key: '/p/alpha', name: 'alpha' }],
    ['b', { key: '/p/beta', name: 'beta' }],
  ]);
  const res = m.groupHeadsByProject(heads, tabs, id => projMap.get(id) || null, k => k === '/p/alpha', 'a1', lineage);
  const alpha = res.blocks[0];
  assert.equal(alpha.kind, 'project');
  assert.equal(alpha.collapsed, true);
  assert.equal(alpha.count, 2);
  // Most urgent across a (done), a1 (waiting), d (running), d1 (error) is 'waiting'.
  assert.equal(alpha.summary, 'waiting');
  // Active subthread a1 belongs to root a inside collapsed alpha -> alpha.active is true.
  assert.equal(alpha.active, true);
  // Collapsed project tabs are omitted from visibleHeads; ⌘1 targets 'b' now.
  eq(ids(res.visibleHeads), ['b']);
  assert.equal(m.shortcutTarget(res.visibleHeads, '1'), 'b');
  // Expanding alpha immediately puts a and d back in visibleHeads.
  const expanded = m.groupHeadsByProject(heads, tabs, id => projMap.get(id) || null, () => false, 'a1', lineage);
  eq(ids(expanded.visibleHeads), ['a', 'd', 'b']);
  assert.equal(expanded.blocks[0].summary, '');
});

test('applyDrop subset reorders tabs inside a project without disturbing other tabs', () => {
  const lineage = L({ a2s: 'a2' });
  const tabs = m.arrange(T('a1', 'x', 'a2', 'a2s', 'y', 'a3'), lineage);
  // Drag a3 (index 2 in project A) to index 0 within project A.
  const plan = { kind: 'subset', units: [['a1'], ['a2'], ['a3']], from: 2, lo: 0, hi: 2 };
  const next = m.applyDrop(tabs, lineage, plan, 0);
  // Project A slots become [a3, a1, a2(+a2s)] while x and y remain in their exact slots.
  eq(ids(next), ['a3', 'x', 'a1', 'y', 'a2', 'a2s']);
});

test('stored preserves valid project metadata on threads and omits it when absent or invalid', () => {
  eq(m.stored({ id: 't1', title: 'T1', project: { key: '/work/app/', name: '' } }),
    { id: 't1', title: 'T1', project: { key: '/work/app', name: 'app' } });
  eq(m.stored({ id: 't1', title: 'T1', project: { key: '', name: 'Recent' } }),
    { id: 't1', title: 'T1' });
  eq(m.stored({ id: 'group:room', title: 'Room', project: { key: '/work/app', name: 'app' } }),
    { id: 'group:room', title: 'Room' });
});

test('CSS covers settings button, settings panel, Apple switch, project groups, and accessibility media queries', () => {
  const css = readFileSync(new URL('src/tabs.css', root), 'utf8');
  const webCss = readFileSync(new URL('src/tabs-web.css', root), 'utf8');
  for (const sel of [
    '#ruoyu-chat-tabs-prefs', '.rt-settings', '.rt-actions', '.rt-prefs-group', '.rt-prefs-row',
    '.rt-switch', '.rt-select', '.rt-proj-group', '.rt-proj-head', '.rt-proj-meta',
    'prefers-reduced-motion:reduce', 'prefers-reduced-transparency:reduce', 'prefers-contrast:more',
  ]) {
    assert.ok(css.includes(sel), `tabs.css missing ${sel}`);
  }
  assert.ok(webCss.includes('#ruoyu-chat-tabs-prefs'));
  assert.ok(webCss.includes('.rt-proj-group'));
  assert.ok(webCss.includes('.rt-settings'));
});

test('settings button sits left of +, uses outline duck SVG, manages focus, persists prefs, and toggles Row 1 project grouping', () => {
  const store = new Map([
    ['ruoyu-horizontal-tabs:v1', JSON.stringify([
      { id: 't1', title: 'Alpha One', project: { key: '/work/alpha', name: 'alpha' } },
      { id: 't2', title: 'Solo Thread' },
      { id: 't3', title: 'Alpha Two', project: { key: '/work/alpha', name: 'alpha' } },
    ])],
  ]);
  const makeEl = tag => {
    const attrs = new Map(), listeners = new Map(), classes = new Set(), children = [];
    let parent = null, inner = '', text = '', hiddenVal = false, checkedVal = false, val = '', disabledVal = false;
    const el = {
      tagName: tag.toUpperCase(),
      id: '',
      type: '',
      tabIndex: 0,
      dataset: {},
      style: { setProperty(k, v) { this[k] = v; } },
      children,
      get firstElementChild() { return children[0] || null; },
      get nextElementSibling() {
        if (!parent) return null;
        const i = parent.children.indexOf(el);
        return i >= 0 ? parent.children[i + 1] || null : null;
      },
      get previousSibling() {
        if (!parent) return null;
        const i = parent.children.indexOf(el);
        return i > 0 ? parent.children[i - 1] : null;
      },
      get parentElement() { return parent; },
      get isConnected() { return !!parent; },
      get hidden() { return hiddenVal; },
      set hidden(v) { hiddenVal = !!v; },
      get checked() { return checkedVal; },
      set checked(v) { checkedVal = !!v; },
      get value() { return val; },
      set value(v) { val = String(v); },
      get disabled() { return disabledVal; },
      set disabled(v) { disabledVal = !!v; },
      get className() { return [...classes].join(' '); },
      set className(s) { classes.clear(); for (const c of String(s).split(/\s+/).filter(Boolean)) classes.add(c); },
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, on) => { const next = on === undefined ? !classes.has(c) : !!on; next ? classes.add(c) : classes.delete(c); return next; },
      },
      get innerHTML() { return inner; },
      set innerHTML(v) { inner = String(v); },
      get textContent() { return text; },
      set textContent(v) { text = String(v); },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'id') el.id = String(v); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      removeAttribute(k) { attrs.delete(k); },
      hasAttribute(k) { return attrs.has(k); },
      append(...nodes) {
        for (const n of nodes) {
          if (!n || typeof n === 'string') continue;
          if (n.parentElement) n.remove();
          n._setParent(el);
          children.push(n);
        }
      },
      prepend(...nodes) {
        for (const n of nodes.reverse()) {
          if (!n || typeof n === 'string') continue;
          if (n.parentElement) n.remove();
          n._setParent(el);
          children.unshift(n);
        }
      },
      insertBefore(n, ref) {
        if (n.parentElement) n.remove();
        n._setParent(el);
        const i = ref ? children.indexOf(ref) : -1;
        if (i < 0) children.push(n); else children.splice(i, 0, n);
      },
      insertAdjacentHTML(_pos, html) { inner += html; },
      replaceChildren(...nodes) { while (children.length) children[0].remove(); el.append(...nodes); },
      remove() {
        if (!parent) return;
        const i = parent.children.indexOf(el);
        if (i >= 0) parent.children.splice(i, 1);
        parent = null;
      },
      _setParent(p) { parent = p; },
      contains(target) {
        if (target === el) return true;
        return children.some(c => c.contains(target));
      },
      closest(sel) {
        let cur = el;
        while (cur) { if (cur.matches(sel)) return cur; cur = cur.parentElement; }
        return null;
      },
      matches(sel) {
        return sel.split(',').some(part => {
          const s = part.trim();
          if (s === '[hidden]') return hiddenVal;
          if (s.startsWith('.')) return classes.has(s.slice(1));
          if (s.startsWith('#')) return el.id === s.slice(1);
          if (s === 'input:not(:disabled)') return el.tagName === 'INPUT' && !disabledVal;
          if (s === 'select:not(:disabled)') return el.tagName === 'SELECT' && !disabledVal;
          if (s === 'button:not(:disabled)') return el.tagName === 'BUTTON' && !disabledVal;
          return false;
        });
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const out = [];
        const walk = node => {
          for (const c of node.children) {
            if (c.matches(sel)) out.push(c);
            walk(c);
          }
        };
        walk(el);
        return out;
      },
      getBoundingClientRect() { return { left: 200, top: 0, right: 1100, bottom: 800, width: 900, height: 800 }; },
      focus() { doc.activeElement = el; },
      addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); },
      removeEventListener(type, fn) { const arr = listeners.get(type); if (arr) { const i = arr.indexOf(fn); if (i >= 0) arr.splice(i, 1); } },
      dispatch(type, ev = {}) {
        const e = { target: el, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...ev };
        for (const fn of [...(listeners.get(type) || [])]) fn(e);
      },
    };
    return el;
  };
  const docListeners = new Map(), winListeners = new Map();
  const body = makeEl('body'), head = makeEl('head'), docEl = makeEl('html'), mainSurface = makeEl('main');
  mainSurface.setAttribute('data-app-shell-main-surface', '');
  body.append(mainSurface);
  docEl.lang = 'en';
  const doc = {
    documentElement: docEl, body, head, activeElement: body,
    createElement: makeEl,
    querySelector: () => null,
    querySelectorAll: sel => (sel.includes('data-app-shell-main-surface') ? [mainSurface] : []),
    addEventListener(t, fn) { if (!docListeners.has(t)) docListeners.set(t, []); docListeners.get(t).push(fn); },
    removeEventListener(t, fn) { const arr = docListeners.get(t); if (arr) { const i = arr.indexOf(fn); if (i >= 0) arr.splice(i, 1); } },
    dispatch(t, ev) { for (const fn of [...(docListeners.get(t) || [])]) fn({ preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...ev }); },
  };
  const win = {
    innerWidth: 1200, innerHeight: 800, screenX: 0, screenY: 0,
    electronBridge: { sendMessageFromView() {} },
    addEventListener(t, fn) { if (!winListeners.has(t)) winListeners.set(t, []); winListeners.get(t).push(fn); },
    removeEventListener(t, fn) { const arr = winListeners.get(t); if (arr) { const i = arr.indexOf(fn); if (i >= 0) arr.splice(i, 1); } },
  };
  class Obs { observe() {} disconnect() {} }
  const sandbox = {
    window: win, document: doc, navigator: { language: 'en' }, location: { href: 'app://-/index.html' },
    URL, AbortController, MutationObserver: Obs, ResizeObserver: Obs,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    getComputedStyle: () => ({ backgroundColor: 'rgb(255, 255, 255)', direction: 'ltr' }),
    requestAnimationFrame: fn => { fn(); return 1; }, cancelAnimationFrame: () => {},
    setTimeout: () => 1, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {},
    performance: { now: () => 1000 },
    innerWidth: 1200, innerHeight: 800,
  };
  const dispose = vm.runInNewContext(source, sandbox)(() => {}, { css: '' });
  try {
    const bar = body.children.find(c => c.id === 'ruoyu-chat-tabs');
    const prefsEl = body.children.find(c => c.id === 'ruoyu-chat-tabs-prefs');
    const list = bar.querySelector('.rt-list');
    assert.ok(bar && prefsEl && !bar.hidden);
    // Default (groupByProject off): Row 1 has 3 flat tabs [t1, t2, t3].
    eq(list.children.map(c => c.dataset.id), ['t1', 't2', 't3']);
    const actions = bar.querySelector('.rt-actions');
    assert.equal(actions.children.length, 2);
    const [settingsBtn, addBtn] = actions.children;
    // Settings button sits immediately to the left of "+" button.
    assert.ok(settingsBtn.classList.contains('rt-settings'));
    assert.ok(addBtn.classList.contains('rt-add'));
    // Outline duck SVG using currentColor, no visible text, has aria-label & title.
    assert.match(settingsBtn.innerHTML, /fill="none"/);
    assert.match(settingsBtn.innerHTML, /stroke="currentColor"/);
    assert.equal(settingsBtn.textContent, '');
    assert.equal(settingsBtn.getAttribute('aria-label'), 'Tab bar settings');
    assert.equal(settingsBtn.title, 'Tab bar settings');
    assert.equal(prefsEl.hidden, true);
    assert.equal(prefsEl.getAttribute('role'), null);
    // Open settings panel: role="dialog", aria-expanded="true", focus moves to first switch.
    settingsBtn.dispatch('click');
    assert.equal(prefsEl.hidden, false);
    assert.equal(prefsEl.getAttribute('role'), 'dialog');
    assert.equal(settingsBtn.getAttribute('aria-expanded'), 'true');
    const groupInput = prefsEl.querySelector('#rt-pref-groupByProject');
    assert.ok(doc.activeElement === groupInput);
    // Toggle groupByProject ON -> Row 1 shows [alpha(t1, t3), t2], tabs storage order unchanged.
    groupInput.checked = true;
    groupInput.dispatch('change');
    assert.equal(list.children.length, 2);
    const projWrap = list.children[0];
    assert.ok(projWrap.classList.contains('rt-proj-group'));
    assert.equal(projWrap.querySelector('.rt-proj-name').textContent, 'alpha');
    eq(projWrap.children.slice(1).map(c => c.dataset.id), ['t1', 't3']);
    assert.equal(list.children[1].dataset.id, 't2');
    // Click project header -> collapses group and shows count (2).
    bar.dispatch('click', { target: projWrap.querySelector('.rt-proj-head') });
    assert.ok(projWrap.classList.contains('rt-proj-collapsed'));
    assert.equal(projWrap.querySelector('.rt-proj-count').textContent, '2');
    assert.equal(projWrap.children.length, 1);
    // Toggle groupByProject OFF -> immediately returns to flat [t1, t2, t3].
    groupInput.checked = false;
    groupInput.dispatch('change');
    eq(list.children.map(c => c.dataset.id), ['t1', 't2', 't3']);
    // Change language -> updates labels immediately and persists prefs.
    const langSel = prefsEl.querySelector('#rt-pref-language');
    langSel.value = 'zh-CN';
    langSel.dispatch('change');
    assert.equal(settingsBtn.getAttribute('aria-label'), '标签栏设置');
    const saved = JSON.parse(store.get('ruoyu-horizontal-tabs:v1:prefs'));
    assert.equal(saved.groupByProject, false);
    assert.equal(saved.language, 'zh-CN');
    // Press Esc -> closes panel, removes role="dialog", returns focus to settings button.
    prefsEl.dispatch('keydown', { key: 'Escape' });
    assert.equal(prefsEl.hidden, true);
    assert.equal(prefsEl.getAttribute('role'), null);
    assert.equal(settingsBtn.getAttribute('aria-expanded'), 'false');
    assert.ok(doc.activeElement === settingsBtn);
    // Open again, then click outside -> closes panel and returns focus when clicking non-interactive space.
    settingsBtn.dispatch('click');
    assert.equal(prefsEl.hidden, false);
    doc.dispatch('pointerdown', { target: body });
    assert.equal(prefsEl.hidden, true);
    assert.ok(doc.activeElement === settingsBtn);
  } finally {
    dispose();
  }
});
