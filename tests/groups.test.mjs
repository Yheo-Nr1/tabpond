// Subthread groups in the tab bar: run with `node --test tests/`.
// src/renderer.js returns its pure helpers when called with { test: true }, before it touches the page.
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
// Values made in the renderer's context have that context's prototypes: compare them as plain data.
const plain = v => JSON.parse(JSON.stringify(v));
const eq = (actual, expected, msg) => assert.deepEqual(plain(actual), plain(expected), msg);
const m = load();
const L = edges => new Map(Object.entries(edges));
const T = (...ids) => ids.map(id => (typeof id === 'string' ? { id, title: id.toUpperCase() } : id));
const ids = list => list.map(x => x.id);
// The same steps webRefresh() runs: lineage, missing main thread tabs, grouping, then what shows.
function pipeline(tabs, { rows = new Map(), tree = null, learned = new Map(), active = '', expanded = {} } = {}) {
  m.learn(learned, rows);
  const lineage = m.lineageFrom(rows, tree, tabs, learned);
  for (const t of tabs) { const p = lineage.get(t.id); if (p) t.parent = p; else delete t.parent; }
  const all = m.arrange(m.addHeads(tabs, lineage, r => ({ id: r, title: r.toUpperCase() })), lineage);
  return { tabs: all, lineage, entries: m.shown(all, lineage, active, r => expanded[r] === true) };
}

test('ancestors and roots, cycle safe', () => {
  const lineage = L({ c: 'b', b: 'a', x: 'y', y: 'x' });
  eq(m.ancestors('c', lineage), ['b', 'a']);
  assert.equal(m.rootOf('c', lineage), 'a');
  assert.equal(m.rootOf('a', lineage), 'a');
  // A cycle of parents never loops: its threads count as main threads.
  assert.equal(m.rootOf('x', lineage), 'x');
  assert.equal(m.rootOf('y', lineage), 'y');
});

test('subthread tabs group under their main thread, depth-first, preserving sibling order', () => {
  const lineage = L({ a1: 'a', a2: 'a', b1: 'b' });
  const tabs = T('a', 'b', 'a1', 'b1', 'c', 'a2');
  eq(ids(m.arrange(tabs, lineage)), ['a', 'a1', 'a2', 'b', 'b1', 'c']);
  // A grandchild opened before its parent still sits under its parent (depth-first).
  const deepLineage = L({ a1: 'a', a2: 'a', deep: 'a1' });
  eq(ids(m.arrange(T('a', 'deep', 'a2', 'a1'), deepLineage)), ['a', 'a2', 'a1', 'deep']);
  eq(ids(m.arrange(T('a', 'a1', 'a2', 'deep'), deepLineage)), ['a', 'a1', 'deep', 'a2']);
});

test('discovered subthreads give open main tabs a badge even before any subthread is opened', () => {
  const lineage = L({ a1: 'a', a2: 'a', a3: 'a', b1: 'b' });
  const tabs = T('a', 'b');
  const discovered = [
    { id: 'a1', title: 'Sub 1', status: 'done' },
    { id: 'a2', title: 'Sub 2', status: 'running', agent: 'claude-code' },
    { id: 'a3', title: 'Sub 3', status: 'waiting' },
    { id: 'b1', title: 'B sub', status: 'running' },
    { id: 'c1', title: 'Orphan', status: 'running' }, // c has no tab: ignored
  ];
  const view = m.withDiscovered(tabs, lineage, discovered, {});
  eq(ids(view), ['a', 'a1', 'a2', 'a3', 'b', 'b1']);
  assert.ok(view.filter(t => t.id.startsWith('a') && t.id !== 'a').every(t => t.discovered));
  // Collapsed on B: A immediately shows its badge (3) and most urgent status (waiting).
  let s = m.shown(view, lineage, 'b', () => false);
  eq(ids(s), ['a', 'b']);
  assert.equal(s[0].kids, 3);
  assert.equal(s[0].summary, 'waiting');
  assert.equal(s[1].kids, 1);
  assert.equal(s[1].summary, 'running');
  // Clicking A's badge expands Row 2 with all 3 discovered subthreads.
  eq(m.toggleAction(view, lineage, 'b', () => false, 'a'), { expand: true, go: 'a' });
  s = m.shown(view, lineage, 'a', r => r === 'a');
  eq(ids(s.filter(e => e.head)), ['a', 'b']);
  eq(ids(s.filter(e => !e.head)), ['a1', 'a2', 'a3']);
  // Single subthread on screen, collapsed: the badge expands, staying on it.
  const oneView = m.withDiscovered(T('a', 'a1'), L({ a1: 'a' }), [{ id: 'a1', title: 'Sub 1' }], {});
  eq(m.toggleAction(oneView, L({ a1: 'a' }), 'a1', () => false, 'a'), { expand: true, go: '' });
  // Closing an opened subthread demotes it back to discovered rather than hiding it forever.
  const openedTabs = m.arrange(T('a', 'a2', 'b'), lineage);
  const removed = m.closing(openedTabs, lineage, 'a2', 'close', m.rowOrder(m.shown(m.withDiscovered(openedTabs, lineage, discovered, {}), lineage, 'a2', () => true), 'a2'));
  eq([...removed], ['a2']);
  const remaining = openedTabs.filter(t => !removed.has(t.id));
  const afterClose = m.withDiscovered(remaining, lineage, discovered, {});
  eq(ids(afterClose), ['a', 'a1', 'a2', 'a3', 'b', 'b1']);
  assert.equal(afterClose.find(t => t.id === 'a2').discovered, true);
});

test('stableDiscovered keeps Row 2 order stable when sidebar expands or re-sorts', () => {
  const seen = new Map();
  const first = m.stableDiscovered([{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }], seen);
  eq(ids(first), ['a1', 'a2', 'a3']);
  // Next refresh delivers rows in reversed order + a brand new subthread a4: a1..a3 stay put, a4 appends.
  const second = m.stableDiscovered([{ id: 'a3' }, { id: 'a4' }, { id: 'a1' }, { id: 'a2' }], seen);
  eq(ids(second), ['a1', 'a2', 'a3', 'a4']);
});

test('discoverFrom respects Show-more overflow, keeps goneId visible on 404, and prevents goneIds from resurrecting', () => {
  const lineage = L({ f1: 'a', f2: 'a', t1: 'a', g1: 'a' });
  const rows = new Map([['a', { title: 'A', agent: '', status: '', parent: '', top: true, open: true }]]);
  const tree = { parents: { t1: 'a', g1: 'a' }, nodes: { t1: { title: 'T1', status: 'running' }, g1: { title: 'G1', status: '' } } };
  // R1: parent a is expanded WITH "Show more" overflow -> learnedInfo forks stay discovered (not pruned).
  const learned1 = new Map([['f1', { title: 'Fork 1', agent: '' }]]);
  let disc = m.discoverFrom(rows, tree, learned1, lineage, new Set(['g1']), '', new Set(['a']));
  eq(ids(disc), ['t1', 'f1']);
  assert.ok(learned1.has('f1'));
  // Without overflow, expanded parent a missing f1 prunes stale learnedInfo f1.
  const learned2 = new Map([['f1', { title: 'Fork 1', agent: '' }]]);
  disc = m.discoverFrom(rows, tree, learned2, lineage, new Set(['g1']), '', new Set());
  eq(ids(disc), ['t1']);
  assert.ok(!learned2.has('f1'));
  // R2a: clicking a gone bubble keeps it in discovery while its 404 page is open (did === goneId).
  disc = m.discoverFrom(rows, tree, new Map(), lineage, new Set(['g1']), 'g1', new Set());
  eq(ids(disc), ['t1', 'g1']);
  // R2b: once 404 is closed (goneId === ''), goneIds keeps g1 out even while tree still lists it.
  disc = m.discoverFrom(rows, tree, new Map(), lineage, new Set(['g1']), '', new Set());
  eq(ids(disc), ['t1']);
});

test('withDiscovered caps per root at 50 while prioritizing running/waiting and newest subthreads', () => {
  const edges = {}, discovered = [];
  for (let i = 1; i <= 60; i++) {
    const id = 'a' + i;
    edges[id] = 'a';
    discovered.push({ id, title: 'Sub ' + i, status: i === 2 ? 'running' : i === 5 ? 'waiting' : '' });
  }
  const lineage = L(edges);
  const view = m.withDiscovered(T('a'), lineage, discovered, {});
  const subs = view.filter(t => t.id !== 'a');
  assert.equal(subs.length, 50);
  // Early active subthreads (a2 running, a5 waiting) and newest (a60) survive the cap; old idle a1 is dropped.
  assert.ok(subs.some(t => t.id === 'a2'));
  assert.ok(subs.some(t => t.id === 'a5'));
  assert.ok(subs.some(t => t.id === 'a60'));
  assert.ok(!subs.some(t => t.id === 'a1'));
});

test('opening a discovered subthread in the middle keeps its slot without jumping', () => {
  const lineage = L({ a1: 'a', a2: 'a', a3: 'a' });
  const discovered = [{ id: 'a1', title: '1' }, { id: 'a2', title: '2' }, { id: 'a3', title: '3' }];
  let tabs = T('a');
  let view = m.withDiscovered(tabs, lineage, discovered, {});
  let entries = m.shown(view, lineage, 'a', () => true);
  // Click a3 first, then a1: visual Row 2 stays [a1, a2, a3] throughout.
  tabs = m.arrange(m.insertTab(tabs, { id: 'a3', title: '3' }, entries, lineage), lineage);
  view = m.withDiscovered(tabs, lineage, discovered, {});
  entries = m.shown(view, lineage, 'a3', () => true);
  eq(ids(entries.filter(e => !e.head)), ['a1', 'a2', 'a3']);
  tabs = m.arrange(m.insertTab(tabs, { id: 'a1', title: '1' }, entries, lineage), lineage);
  eq(ids(tabs), ['a', 'a1', 'a3']);
  view = m.withDiscovered(tabs, lineage, discovered, {});
  entries = m.shown(view, lineage, 'a1', () => true);
  eq(ids(entries.filter(e => !e.head)), ['a1', 'a2', 'a3']);
});

test('a subthread opened on its own gets its main thread as a tab, placed where it was', () => {
  const lineage = L({ a1: 'a' });
  const out = m.addHeads(T('x', 'a1'), lineage, r => ({ id: r, title: 'Main' }));
  eq(ids(out), ['x', 'a', 'a1']);
  // A main thread that may not come back (just closed) is left out.
  eq(ids(m.addHeads(T('a1'), lineage, () => null)), ['a1']);
});

test('acceptance: A has 3 subthreads; switching to B hides them, back on A they return', () => {
  const lineage = L({ a1: 'a', a2: 'a', a3: 'a' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'a3', 'b'), lineage);
  // On B: none of A's subthread tabs show, A's tab says it has three.
  let shown = m.shown(tabs, lineage, 'b', () => true);
  eq(ids(shown), ['a', 'b']);
  assert.equal(shown[0].kids, 3);
  assert.equal(shown[0].open, false);
  // Back on A, collapsed by default: only A shows.
  shown = m.shown(tabs, lineage, 'a', () => false);
  eq(ids(shown), ['a', 'b']);
  // Expanded: A's subthreads follow it, each can be picked.
  shown = m.shown(tabs, lineage, 'a', r => r === 'a');
  eq(ids(shown), ['a', 'a1', 'a2', 'a3', 'b']);
  assert.ok(shown.slice(1, 4).every(e => !e.head && e.root === 'a' && e.parent === 'a'));
  assert.equal(shown[0].open, true);
});

test('a collapsed group shows no subthreads, even the one on screen; expanded shows them all', () => {
  const lineage = L({ a1: 'a', a2: 'a', deep: 'a1' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'deep'), lineage);
  const shown = m.shown(tabs, lineage, 'deep', () => false);
  eq(ids(shown), ['a']);
  assert.equal(shown[0].open, false);
  assert.equal(shown[0].kids, 3);
  const open = m.shown(tabs, lineage, 'deep', () => true);
  eq(ids(open), ['a', 'a1', 'deep', 'a2']);
  assert.equal(open.find(e => e.id === 'deep').depth, 2);
});

test('collapsed groups sum up the state of their hidden subthreads; shown ones keep their own', () => {
  const lineage = L({ a1: 'a', a2: 'a', a3: 'a' });
  const tabs = m.arrange([{ id: 'a', title: 'A' }, { id: 'a1', title: '', status: 'done' },
    { id: 'a2', title: '', status: 'running' }, { id: 'a3', title: '', status: 'waiting' }, { id: 'b', title: 'B' }], lineage);
  assert.equal(m.shown(tabs, lineage, 'b', () => false)[0].summary, 'waiting');
  // a3 on screen but collapsed: the badge sums up every hidden subthread, a3 included.
  assert.equal(m.shown(tabs, lineage, 'a3', () => false)[0].summary, 'waiting');
  // Expanded, each shows its own state and the badge has nothing hidden to sum up.
  const shown = m.shown(tabs, lineage, 'a3', () => true);
  assert.equal(shown[0].summary, '');
  assert.equal(shown.find(e => e.id === 'a3').tab.status, 'waiting');
  assert.equal(m.shown(tabs, lineage, 'a', () => true)[0].summary, '');
  assert.equal(m.urgent('error', 'running'), 'error');
});

test('threads without subthreads, drafts and group chats behave as before', () => {
  const tabs = [{ id: 'x', title: 'X' }, { id: 'group:room1', title: 'Room' }, { id: 'draft-1', title: '', draft: true }];
  const { tabs: out, entries } = pipeline(tabs.slice(), { tree: { parents: { 'group:room1': 'x' }, nodes: {} }, active: 'x' });
  eq(ids(out), ['x', 'group:room1', 'draft-1']);
  assert.ok(entries.every(e => e.head && e.kids === 0));
});

test('lineage: sidebar rows win over the tree, which wins over what tabs remember', () => {
  const rows = new Map([
    ['a1', m.rowFacts('session:a1', 'a', '1', null)],
    ['b', m.rowFacts('session:b', null, '0', 'false')],
  ]);
  const tree = { revision: 1, parents: { a1: 'zz', t1: 't' }, handoffs: { h1: { sourceThreadId: 'h', createdAtMs: 1 } }, nodes: {}, truncated: false };
  const tabs = [{ id: 'b', title: '', parent: 'old' }, { id: 'r1', title: '', parent: 'r' }];
  const lineage = m.lineageFrom(rows, tree, tabs, new Map());
  assert.equal(lineage.get('a1'), 'a');     // sidebar row
  assert.equal(lineage.get('t1'), 't');     // delegation from the tree
  assert.equal(lineage.get('h1'), 'h');     // context handoff from the tree
  assert.equal(lineage.get('r1'), 'r');     // remembered: nothing says otherwise
  assert.equal(lineage.has('b'), false);    // shown at the top level of its project: a main thread now
});

test('lineage: falls back to the tree and to what the sidebar showed when rows are gone', () => {
  const learned = new Map();
  // Sidebar expanded: child rows carry their parent.
  pipeline(T('a', 'f1'), { rows: new Map([['f1', m.rowFacts('session:f1', 'a', '1', null)]]), learned });
  // Sidebar collapsed (no child rows), the fork is not in the tree: still grouped.
  let r = pipeline(T('a', 'f1'), { learned, tree: { parents: {}, nodes: {}, truncated: false } });
  assert.equal(r.lineage.get('f1'), 'a');
  // A delegation known only to the tree.
  r = pipeline(T('d1', 'x'), { tree: { parents: { d1: 'p' }, nodes: { d1: {}, p: {} }, truncated: false }, active: 'd1' });
  eq(ids(r.tabs), ['p', 'd1', 'x']);
  // After a reload, before tree or sidebar arrive: the saved parent.
  const saved = JSON.parse(JSON.stringify(r.tabs.map(m.stored)));
  assert.equal(saved.find(t => t.id === 'd1').parent, 'p');
  r = pipeline(saved, { active: 'x' });
  eq(ids(r.entries), ['p', 'x']);
});

test('lineage ignores parents saved on group chats and malformed ids', () => {
  const tabs = [{ id: 'group:room', title: '', parent: 'p' }, { id: 'bad id!', title: '', parent: 'p' }, { id: 'c', title: '', parent: 'p' }];
  const lineage = m.lineageFrom(new Map(), null, tabs, new Map());
  eq([...lineage.entries()], [['c', 'p']]);
});

test('rowFacts reads the sidebar thread tree attributes', () => {
  eq(m.rowFacts('session:c', 'p', '1', null), { parent: 'p', top: false, open: undefined });
  eq(m.rowFacts('session:p', null, '0', 'true'), { parent: '', top: true, open: true });
  // Recent rows are a flat list: they never prove a thread is a main thread.
  assert.equal(m.rowFacts('recent:p', null, '0', null).top, false);
  assert.equal(m.rowFacts('session:p', 'group:x', '1', null).parent, '');
});

test('multi-level subthreads join the topmost thread; unknown parents degrade to main threads', () => {
  const { tabs, entries } = pipeline(T('c'), { tree: { parents: { c: 'b', b: 'a' }, nodes: {} }, active: 'c' });
  eq(ids(tabs), ['a', 'c']);           // only the main thread tab is added, not b
  eq(ids(entries), ['a']);             // collapsed: c hides under a's badge
  const open = m.shown(tabs, new Map([['c', 'b'], ['b', 'a']]), 'c', () => true);
  eq(ids(open), ['a', 'c']);
  assert.equal(open[1].parent, 'b');
  const lone = pipeline(T('orphan', 'x'), { active: 'orphan' });
  eq(ids(lone.entries), ['orphan', 'x']);
});

test('only the badge opens a group: a subthread on screen stays hidden until then', () => {
  const lineage = L({ a1: 'a' });
  const tabs = m.arrange(T('a', 'a1', 'b'), lineage);
  const head = m.shown(tabs, lineage, 'a1', () => false)[0];
  assert.equal(head.open, false);   // the badge offers to expand
  eq(m.toggleAction(tabs, lineage, 'a1', () => false, 'a'), { expand: true, go: '' });
  // Expanded, the badge collapses again, staying on the subthread.
  eq(m.toggleAction(tabs, lineage, 'a1', () => true, 'a'), { expand: false, go: '' });
  // A chain a -> a1 -> a2 with a2 on screen is the same.
  const chain = L({ a1: 'a', a2: 'a1' }), tabs2 = m.arrange(T('a', 'a1', 'a2'), chain);
  assert.equal(m.shown(tabs2, chain, 'a2', () => false)[0].open, false);
  eq(m.toggleAction(tabs2, chain, 'a2', () => false, 'a'), { expand: true, go: '' });
  // On the main thread, the single subthread is hidden and the badge expands it.
  assert.equal(m.shown(tabs, lineage, 'a', () => false)[0].open, false);
  eq(m.toggleAction(tabs, lineage, 'a', () => false, 'a'), { expand: true, go: '' });
  // A group without subthreads is never "open".
  assert.equal(m.shown(T('x'), L({}), 'x', () => true)[0].open, false);
});

test('collapsing with other subthreads to hide keeps the one on screen', () => {
  const lineage = L({ a1: 'a', a2: 'a', a3: 'a' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'a3', 'b'), lineage);
  eq(m.toggleAction(tabs, lineage, 'a1', () => true, 'a'), { expand: false, go: '' });
  eq(ids(m.shown(tabs, lineage, 'a1', () => false)), ['a', 'b']);
  // Collapsed on a1: the badge expands without moving.
  eq(m.toggleAction(tabs, lineage, 'a1', () => false, 'a'), { expand: true, go: '' });
  // From another group: open A, expanded.
  eq(m.toggleAction(tabs, lineage, 'b', () => false, 'a'), { expand: true, go: 'a' });
});

test('drag preview crosses a project as one block and reverses without accumulating offsets', () => {
  const units = [{ left: 0, width: 100 }, { left: 106, width: 320 }, { left: 432, width: 100 }];
  const plan = { from: 0, lo: 0, hi: 2 };
  // The project midpoint is 266. The leading edge must pass it to swap.
  eq(m.dragPreview(units, plan, 166), { dx: 166, to: 0 });
  eq(m.dragPreview(units, plan, 167), { dx: 167, to: 1 });
  eq(m.dragPreview(units, plan, 900), { dx: 432, to: 2 });
  eq(m.dragPreview(units, plan, 40), { dx: 40, to: 0 });
  eq(m.dragPreview(units, { ...plan, from: 2 }, -900), { dx: -432, to: 0 });
});

test('a Row 2 subtree stays between siblings of the same parent in either reading direction', () => {
  const units = [0, 102, 306, 408].map((left, i) => ({ left, width: i === 1 ? 202 : 100 }));
  const plan = { from: 1, lo: 1, hi: 2 };
  eq(m.dragPreview(units, plan, -150), { dx: 0, to: 1 });
  eq(m.dragPreview(units, plan, 90), { dx: 90, to: 2 });
  eq(m.dragPreview(units, plan, 400), { dx: 102, to: 2 });
  const rtl = units.map(u => ({ ...u, left: u.left - 508 }));
  eq(m.dragPreview(rtl, plan, 400), { dx: 102, to: 2 });
  eq(m.dragPreview(units, { ...plan, hi: 1 }, 90), { dx: 0, to: 1 });
});

test('drag gap stays inside the units a tab can swap with', () => {
  // a (head) at 0..100, a1 98..198, a2 196..296 (subthread tabs overlap by the -2px margin
  // that eats the 2px gap), b 298..398.
  const units = [{ left: 0, width: 100 }, { left: 100, width: 98 }, { left: 198, width: 98 }, { left: 298, width: 100 }];
  // Last subthread of the group (from = hi): the gap to b is outside its range; use a1's.
  assert.equal(m.unitGap(units, 2, 1, 2), 0);
  assert.equal(m.unitGap(units, 1, 1, 2), 0);
  // A group unit among groups uses its real neighbour.
  assert.equal(m.unitGap([{ left: 0, width: 296 }, { left: 298, width: 100 }], 0, 0, 1), 2);
  assert.equal(m.unitGap([{ left: 0, width: 100 }], 0, 0, 0), 0);
});

test('close: a main thread tab closes its group, a subthread tab only itself and what hangs from it', () => {
  const lineage = L({ a1: 'a', a2: 'a', deep: 'a1' });
  const tabs = m.arrange(T('a', 'a1', 'deep', 'a2', 'b'), lineage);
  const order = ids(m.shown(tabs, lineage, 'a', () => true));
  eq([...m.closing(tabs, lineage, 'a', 'close', order)].sort(), ['a', 'a1', 'a2', 'deep']);
  eq([...m.closing(tabs, lineage, 'a1', 'close', order)].sort(), ['a1', 'deep']);
  eq([...m.closing(tabs, lineage, 'a2', 'close', order)], ['a2']);
});

test('close others, to the right (same row) and all, in two-row layout', () => {
  const lineage = L({ a1: 'a', a2: 'a', b1: 'b' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'b', 'b1', 'c'), lineage);
  // Expanded A on screen: Row 1 = [a, b, c], Row 2 = [a1, a2] (b1 hidden inside b).
  const entries = m.shown(tabs, lineage, 'a1', () => true);
  eq(ids(entries), ['a', 'a1', 'a2', 'b', 'c']);
  eq(m.rowOrder(entries, 'a'), ['a', 'b', 'c']);
  eq(m.rowOrder(entries, 'a1'), ['a1', 'a2']);
  // Others from a subthread keeps it and its main thread.
  eq([...m.closing(tabs, lineage, 'a1', 'others', m.rowOrder(entries, 'a1'))].sort(), ['a2', 'b', 'b1', 'c']);
  // Others from a main thread keeps its whole group.
  eq([...m.closing(tabs, lineage, 'b', 'others', m.rowOrder(entries, 'b'))].sort(), ['a', 'a1', 'a2', 'c']);
  // To the right of main tab A in Row 1: closes b (with b1) and c, keeping A and its Row 2 subthreads!
  eq([...m.closing(tabs, lineage, 'a', 'right', m.rowOrder(entries, 'a'))].sort(), ['b', 'b1', 'c']);
  // To the right of subthread a1 in Row 2: only closes a2, never Row 1's b or c!
  eq([...m.closing(tabs, lineage, 'a1', 'right', m.rowOrder(entries, 'a1'))].sort(), ['a2']);
  // Last subthread in Row 2 has nothing to its right.
  assert.equal(m.closing(tabs, lineage, 'a2', 'right', m.rowOrder(entries, 'a2')).size, 0);
  // Collapsed on c: Row 1 = [a, b, c].
  const entries2 = m.shown(tabs, lineage, 'c', () => false);
  eq([...m.closing(tabs, lineage, 'a', 'right', m.rowOrder(entries2, 'a'))].sort(), ['b', 'b1', 'c']);
  assert.equal(m.closing(tabs, lineage, 'c', 'right', m.rowOrder(entries2, 'c')).size, 0);
  assert.equal(m.closing(tabs, lineage, 'a', 'all', m.rowOrder(entries2, 'a')).size, 6);
});

test('after closing the selected tab, the next one stays in its group and prefers opened tabs over discovered bubbles', () => {
  const lineage = L({ a1: 'a', a2: 'a', a3: 'a' });
  const order = ['a', 'a1', 'a2', 'a3', 'b'];
  assert.equal(m.pickNext(order, new Set(['a2']), 'a2', lineage), 'a3');
  assert.equal(m.pickNext(order, new Set(['a3']), 'a3', lineage), 'a2');
  assert.equal(m.pickNext(order, new Set(['a', 'a1', 'a2', 'a3']), 'a', lineage), 'b');
  assert.equal(m.pickNext(['b'], new Set(['b']), 'b', lineage), '');
  // With opened set: closing a1 skips unopened discovered a2/a3 and returns to main tab a.
  assert.equal(m.pickNext(order, new Set(['a1']), 'a1', lineage, new Set(['a', 'b'])), 'a');
  // If a3 IS opened while a2 is discovered, closing a1 jumps to opened a3 instead of auto-opening a2.
  assert.equal(m.pickNext(order, new Set(['a1']), 'a1', lineage, new Set(['a', 'a3', 'b'])), 'a3');
});

test('drag: a main tab moves its group in Row 1, a subthread tab moves among siblings in Row 2', () => {
  const lineage = L({ a1: 'a', a2: 'a', b1: 'b' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'b', 'b1', 'c'), lineage);
  const entries = m.shown(tabs, lineage, 'a', () => true);
  // Row 1 units hold only main tabs; their Row 2 subthreads travel with them in tabs.
  const plan = m.dragPlan(entries, 'a', lineage);
  eq(plan.units, [['a'], ['b'], ['c']]);
  eq(ids(m.applyDrop(tabs, lineage, plan, 2)), ['b', 'b1', 'c', 'a', 'a1', 'a2']);
  // b's hidden subthread travels with it.
  const planB = m.dragPlan(entries, 'b', lineage);
  eq(ids(m.applyDrop(tabs, lineage, planB, 0)), ['b', 'b1', 'a', 'a1', 'a2', 'c']);
  // Row 2 units cover only Row 2 subthreads (0-based within Row 2).
  const sub = m.dragPlan(entries, 'a2', lineage);
  assert.equal(sub.kind, 'member');
  eq(sub.units, [['a1'], ['a2']]);
  eq([sub.lo, sub.hi, sub.from], [0, 1, 1]);
  eq(ids(m.applyDrop(tabs, lineage, sub, 0)), ['a', 'a2', 'a1', 'b', 'b1', 'c']);
  // Dropped in place: nothing changes.
  assert.equal(m.applyDrop(tabs, lineage, sub, 1), tabs);
});

test('drag in Row 2 with multi-level subthreads moves a subtree together and keeps grandchildren inside their parent', () => {
  const lineage = L({ a1: 'a', d1: 'a1', d2: 'a1', a2: 'a' });
  const tabs = m.arrange(T('a', 'a1', 'd1', 'd2', 'a2'), lineage);
  const entries = m.shown(tabs, lineage, 'a', () => true);
  // Dragging a1 carries d1 and d2 past a2.
  const planA1 = m.dragPlan(entries, 'a1', lineage);
  eq(planA1.units, [['a1', 'd1', 'd2'], ['a2']]);
  eq([planA1.lo, planA1.hi, planA1.from], [0, 1, 0]);
  eq(ids(m.applyDrop(tabs, lineage, planA1, 1)), ['a', 'a2', 'a1', 'd1', 'd2']);
  // Dragging d2 swaps only with d1 under a1, never crossing outside a1.
  const planD2 = m.dragPlan(entries, 'd2', lineage);
  eq(planD2.units, [['a1'], ['d1'], ['d2'], ['a2']]);
  eq([planD2.lo, planD2.hi, planD2.from], [1, 2, 2]);
  eq(ids(m.applyDrop(tabs, lineage, planD2, 1)), ['a', 'a1', 'd2', 'd1', 'a2']);
});

test('a collapsed group has no Row 2 to drag in', () => {
  const lineage = L({ a1: 'a', a2: 'a', a3: 'a' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'a3'), lineage);
  const entries = m.shown(tabs, lineage, 'a2', () => false);   // Row 1: [a], no Row 2
  assert.equal(m.dragPlan(entries, 'a2', lineage), null);
});

test('shortcuts count Row 1 main tabs only so expanding subthreads never shifts ⌘1–⌘9', () => {
  const lineage = L({ a1: 'a', a2: 'a' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'b', 'c'), lineage);
  const collapsed = m.shown(tabs, lineage, 'b', () => true);
  assert.equal(m.shortcutTarget(collapsed, '2'), 'b');
  assert.equal(m.shortcutTarget(collapsed, '9'), 'c');
  assert.equal(m.shortcutTarget(collapsed, '5'), '');
  const open = m.shown(tabs, lineage, 'a', () => true);
  assert.equal(m.shortcutTarget(open, '1'), 'a');
  assert.equal(m.shortcutTarget(open, '2'), 'b');
  assert.equal(m.shortcutTarget(open, '3'), 'c');
  assert.equal(m.shortcutTarget(open, '4'), '');
  assert.equal(m.shortcutTarget(open, '9'), 'c');
});

test('too many tabs: the oldest leaf outside the group on screen goes first', () => {
  const lineage = L({ a1: 'a', a2: 'a' });
  const tabs = m.arrange(T('a', 'a1', 'a2', 'x', 'y'), lineage);
  eq(ids(m.trimTabs(tabs, lineage, 'a1', 4)), ['a', 'a1', 'a2', 'y']);
  // Only the group on screen is left: its oldest subthread goes, never its main thread or the selection.
  eq(ids(m.trimTabs(m.arrange(T('a', 'a1', 'a2'), lineage), lineage, 'a2', 2)), ['a', 'a2']);
});

test('dragging in Row 2 with many discovered subthreads records subOrder without promoting into tabs or triggering MAX_TABS eviction', () => {
  const edges = {}, discovered = [];
  for (let i = 1; i <= 20; i++) {
    const id = 'a' + i;
    edges[id] = 'a';
    discovered.push({ id, title: 'Sub ' + i });
  }
  const lineage = L(edges);
  // 30 real tabs already open (full MAX_TABS): a + a5 + m1..m28.
  const tabs = m.arrange(T('a', 'a5', ...Array.from({ length: 28 }, (_, i) => 'm' + (i + 1))), lineage);
  assert.equal(tabs.length, 30);
  const view = m.withDiscovered(tabs, lineage, discovered, {});
  const entries = m.shown(view, lineage, 'a', () => true);
  const plan = m.dragPlan(entries, 'a20', lineage);
  const { tabs: nextTabs, subOrder } = m.dropMember(tabs, view, lineage, plan, 0, {});
  // tabs length stays 30; zero unrelated tabs evicted; discovered a20 is NOT promoted into tabs.
  assert.equal(nextTabs.length, 30);
  assert.ok(!nextTabs.some(t => t.id === 'a20'));
  eq(subOrder.a.slice(0, 3), ['a20', 'a1', 'a2']);
  // withDiscovered respects subOrder on subsequent refreshes, and new subthread a21 appends at end.
  const nextLineage = L({ ...edges, a21: 'a' });
  const nextView = m.withDiscovered(nextTabs, nextLineage, [...discovered, { id: 'a21', title: 'Sub 21' }], subOrder);
  const subs = m.shown(nextView, nextLineage, 'a', () => true).filter(e => !e.head);
  eq(ids(subs).slice(0, 3), ['a20', 'a1', 'a2']);
  assert.equal(subs.at(-1).id, 'a21');
});

test('persistence: parents, expand states and subOrder survive a reload, bad values do not', () => {
  eq((m.stored({ id: 'c', title: 'C', agent: 'codex', parent: 'p', status: 'running' })), { id: 'c', title: 'C', agent: 'codex', parent: 'p' });
  eq((m.stored({ id: 'c', title: 'C', parent: 'c' })), { id: 'c', title: 'C' });
  eq((m.stored({ id: 'c', title: 'C', parent: 'group:x' })), { id: 'c', title: 'C' });
  // Odd storage: a group chat or a malformed id never gets a parent.
  eq((m.stored({ id: 'group:room', title: 'R', parent: 'p' })), { id: 'group:room', title: 'R' });
  eq((m.stored({ id: 'bad id!', title: 'X', parent: 'p' })), { id: 'bad id!', title: 'X' });
  assert.ok(m.valid({ id: 'c', title: 'C', parent: 'p' }));
  eq((m.restoreGroups('{"a":true,"b":false,"c":"yes","group:x":true}')), { a: true, b: false });
  eq((m.restoreGroups('not json')), {});
  eq((m.restoreGroups(null)), {});
  eq((m.restoreSubOrder('{"a":["a2","a1","a","a2","bad id!"],"group:x":["b1"],"bad":"nope"}')), { a: ['a2', 'a1'] });
  eq((m.restoreSubOrder('not json')), {});
  eq((m.restoreSubOrder(null)), {});
});

test('every language has every string, and placeholders survive translation', () => {
  for (const [lang, row] of Object.entries(m.STRINGS)) {
    assert.equal(row.length, m.KEYS.length, lang);
    assert.ok(m.LANG_NAMES[lang], `LANG_NAMES missing ${lang}`);
    const at = k => row[m.KEYS.indexOf(k)];
    assert.match(at('subsShow'), /\{n\}/, lang);
    assert.match(at('subsHide'), /\{n\}/, lang);
    assert.match(at('subOf'), /\{t\}/, lang);
    assert.match(at('projExpand'), /\{t\}/, lang);
    assert.match(at('projExpand'), /\{n\}/, lang);
    assert.match(at('projCollapse'), /\{t\}/, lang);
    assert.match(at('projCollapse'), /\{n\}/, lang);
  }
  eq(Object.keys(m.LANG_NAMES).sort(), Object.keys(m.STRINGS).sort());
  assert.equal(m.fmt('Show subthreads ({n})', { n: 3 }), 'Show subthreads (3)');
});

test('the Codex desktop app ids still parse (no web API)', () => {
  const desk = load(null);
  assert.ok(desk.valid({ id: 'client-new-thread:abc', title: '' }));
  assert.ok(!desk.valid({ id: 'web-remote:abc', title: '' }));
});

test('renderer stays one function expression without patterns the CodexHost registry blocks', () => {
  assert.match(source.trim(), /^\/\*[\s\S]*?\*\/\s*(\/\/.*\n\s*)*\(function installTabs\(navigate, options\) \{/);
  assert.ok(source.trim().endsWith('})'));
  for (const bad of [/\beval\s*\(/, /\bnew\s+Function\b/, /\bchild_process\b/, /\bdocument\.cookie\b/, /\bsendBeacon\b/, /\bnew\s+WebSocket\b/])
    assert.doesNotMatch(source, bad);
  // The app's own elements change only through marks: no style or class writes on them.
  assert.doesNotMatch(source, /\b(?:row|r|header|conv|host|page|spaced|main)\.(?:style|className|classList)\b/);
});

test('islandPlace centres the island under its parent tab and keeps it inside the bar', () => {
  // Parent in the middle: centred, tether in the middle of the island.
  eq(m.islandPlace(900, 450, 300), { left: 300, tether: 150 });
  // Parent near the left edge: pushed in to the margin, tether still over the parent.
  eq(m.islandPlace(900, 100, 300), { left: 10, tether: 90 });
  // Parent near the right edge: pulled back inside, tether kept off the rounded end.
  eq(m.islandPlace(900, 895, 300), { left: 590, tether: 284 });
  // Parent scrolled out of view to the left: margin, tether clamped to the island's start.
  eq(m.islandPlace(900, -60, 300), { left: 10, tether: 16 });
  // Island wider than the bar allows (CSS caps it at the bar minus margins): starts at the margin.
  eq(m.islandPlace(400, 200, 380), { left: 10, tether: 190 });
  // Nothing measured yet.
  eq(m.islandPlace(0, 100, 300), { left: 10, tether: 150 });
});

test('stashPick shows the most urgent unopened subthreads first, in Row 2 order otherwise', () => {
  const items = [{ id: 'a' }, { id: 'b', status: 'done' }, { id: 'c', status: 'waiting' }, { id: 'd' }, { id: 'e', status: 'running' }, { id: 'f', status: 'error' }];
  eq(m.stashPick(items).map(t => t.id), ['c', 'f', 'e']);
  eq(m.stashPick(items, 5).map(t => t.id), ['c', 'f', 'e', 'b', 'a']);
  eq(m.stashPick([{ id: 'x' }, { id: 'y' }]).map(t => t.id), ['x', 'y']);
  eq(m.stashPick([]), []);
});

test('visiblePlan drags a Row 2 tab only past tabs on screen; stacked ones keep their slots', () => {
  const lineage = new Map([['a', 'R'], ['b', 'R'], ['c', 'R'], ['d', 'R'], ['b1', 'b']]);
  const entries = [{ id: 'R', head: true, root: 'R' }, ...['a', 'b', 'b1', 'c', 'd'].map(id => ({ id, root: 'R', head: false }))];
  const plan = m.dragPlan(entries, 'd', lineage);
  eq(plan.units, [['a'], ['b', 'b1'], ['c'], ['d']]);
  // b (with b1) and c are opened, a is stacked out of sight.
  const shown = new Set(['b', 'b1', 'c', 'd']);
  const vis = m.visiblePlan(plan, id => shown.has(id));
  const core = v => ({ kind: v.kind, units: v.units, from: v.from, lo: v.lo, hi: v.hi });
  eq(core(vis), { kind: 'member', units: [['b', 'b1'], ['c'], ['d']], from: 2, lo: 0, hi: 2 });
  // Dropping d first on screen puts it before b; the stacked a stays where it was.
  const tabs = ['R', 'b', 'b1', 'c', 'd'].map(id => ({ id }));
  const view = ['R', 'a', 'b', 'b1', 'c', 'd'].map(id => ({ id }));
  const res = m.dropMember(tabs, view, lineage, vis, 0, {});
  eq(res.subOrder.R, ['a', 'd', 'b', 'b1', 'c']);
  eq(res.tabs.map(t => t.id), ['R', 'd', 'b', 'b1', 'c']);
  // The dragged unit always stays in the plan, even when it is the only one on screen.
  eq(core(m.visiblePlan(plan, () => false)), { kind: 'member', units: [['d']], from: 0, lo: 0, hi: 0 });
  assert.equal(m.visiblePlan(null, () => true), null);
});

test('visiblePlan moves whole subtrees: a hidden unit between subtrees of different sizes keeps its slot', () => {
  const lineage = new Map([['A', 'R'], ['A1', 'A'], ['X', 'R'], ['B', 'R']]);
  const entries = [{ id: 'R', head: true, root: 'R' }, ...['A', 'A1', 'X', 'B'].map(id => ({ id, root: 'R', head: false }))];
  const view = ['R', 'A', 'A1', 'X', 'B'].map(id => ({ id }));
  const tabs = ['R', 'A', 'A1', 'B'].map(id => ({ id }));
  const onScreen = id => id !== 'X';
  // B before A: the stacked X stays in the middle slot.
  const left = m.visiblePlan(m.dragPlan(entries, 'B', lineage), onScreen);
  eq(left.units, [['A', 'A1'], ['B']]);
  const res = m.dropMember(tabs, view, lineage, left, 0, {});
  eq(res.subOrder.R, ['B', 'X', 'A', 'A1']);
  eq(res.tabs.map(t => t.id), ['R', 'B', 'A', 'A1']);
  // A (with A1) after B: same, the other way round.
  const right = m.visiblePlan(m.dragPlan(entries, 'A', lineage), onScreen);
  const back = m.dropMember(tabs, view, lineage, right, 1, {});
  eq(back.subOrder.R, ['B', 'X', 'A', 'A1']);
  eq(back.tabs.map(t => t.id), ['R', 'B', 'A', 'A1']);
  // Starting from B, X, A, A1: A back in front leaves X between them again.
  const view2 = ['R', 'B', 'X', 'A', 'A1'].map(id => ({ id }));
  const entries2 = [{ id: 'R', head: true, root: 'R' }, ...['B', 'X', 'A', 'A1'].map(id => ({ id, root: 'R', head: false }))];
  const again = m.dropMember(['R', 'B', 'A', 'A1'].map(id => ({ id })), view2, lineage, m.visiblePlan(m.dragPlan(entries2, 'A', lineage), onScreen), 0, {});
  eq(again.subOrder.R, ['A', 'A1', 'X', 'B']);
});

test('islandFollow moves the island with its parent only as far as the bar allows', () => {
  const anchor = { width: 900, center: 450, iw: 300, x: 300 };
  eq(m.islandFollow(anchor, 50), { dx: 50, tether: 150 });
  // Pulled right past the edge: the island stops 10 px inside, the tether keeps pointing at the parent.
  eq(m.islandFollow(anchor, 300), { dx: 290, tether: 160 });
  eq(m.islandFollow(anchor, -400), { dx: -290, tether: 40 });
  eq(m.islandFollow(anchor, 0), { dx: 0, tether: 150 });
});

test('styles cover the subthread island, its stack, one-shot animation and the summary island offsets', () => {
  const css = readFileSync(new URL('src/tabs.css', root), 'utf8');
  const webCss = readFileSync(new URL('src/tabs-web.css', root), 'utf8');
  assert.ok(css.includes('#ruoyu-chat-tabs-menu[data-kind=stash]{max-height:calc(100dvh - 8px);overflow-y:auto'), 'long stack menu scrolls');
  for (const q of ['prefers-reduced-transparency:reduce', 'prefers-contrast:more']) {
    const rule = webCss.slice(webCss.indexOf('@media(' + q + ')')).split('\n')[0];
    assert.ok(rule.includes('--rt-island-blur:none'), q + ' turns the web island blur off');
  }
  for (const sel of ['.rt-kids', '.rt-sub', '.rt-sub[hidden]', '.rt-sub-leaving{pointer-events:none}', '.rt-proj-ghost{position:absolute', '.rt-child', '.rt-discovered', '.rt-stashed', '.rt-stash', '.rt-ava', '.rt-nested', '.rt-group-open', '.rt-ancestor-active', '#ruoyu-chat-tabs[data-island]{overflow:visible}']) {
    assert.ok(css.includes(sel), sel);
  }
  // Colours come from the theme tokens, so light and dark both work.
  assert.match(css, /--rt-band:color-mix\(in srgb,var\(--rt-fg\)/);
  assert.ok(webCss.includes('.rt-kids'));
  // The island floats over the conversation: it sits just under the bar, which keeps one row.
  assert.match(css, /#ruoyu-chat-tabs \.rt-sub\{[^}]*position:absolute;z-index:2;top:calc\(100% \+ 6px\)/);
  assert.ok(webCss.includes('.rt-web-slot:has(>#ruoyu-chat-tabs[data-island]){z-index:30}'));
  // The summary islands keep their one-row offsets (38px, 70px for a group chat); nothing moves for Row 2.
  assert.ok(webCss.includes('margin-top:38px!important'));
  assert.ok(webCss.includes('margin-top:70px!important'));
  for (const gone of ['data-rows', '--rt-sub-band', 'margin-top:84px', 'margin-top:116px', 'margin-top:102px']) {
    assert.ok(!css.includes(gone) && !webCss.includes(gone), gone);
  }
});

test('easeOut follows the bar curve and easeOutInv undoes it', () => {
  assert.equal(m.easeOut(0), 0);
  assert.equal(m.easeOut(1), 1);
  assert.ok(m.easeOut(0.25) > 0.6, 'ease-out: most of the way early');
  for (const v of [0.1, 0.5, 0.9]) assert.ok(Math.abs(m.easeOut(m.easeOutInv(v)) - v) < 1e-6);
});

test('a folding group\'s ghost out-ranks .rt-proj-group, so it leaves the row\'s flow and keeps its slot', () => {
  // The ghost is a copy of the group and carries .rt-proj-group: a rule of equal weight placed
  // earlier lost to its position:relative and margins, and the ghost was laid out at the end of
  // the row, then shifted by its left/top (1.12.3: "the folding animation flies").
  const css = readFileSync(new URL('src/tabs.css', root), 'utf8') + '\n' + readFileSync(new URL('src/tabs-web.css', root), 'utf8');
  const ghostRule = '#ruoyu-chat-tabs .rt-proj-group.rt-proj-ghost{';
  const at = css.indexOf(ghostRule);
  assert.ok(at >= 0, 'the ghost rule names both classes');
  assert.match(css.slice(at, css.indexOf('}', at)), /position:absolute;.*margin:0/);
  // Every rule of the same or lower weight that positions or spaces the group comes before it.
  for (const m of css.matchAll(/#ruoyu-chat-tabs \.rt-proj-group(?::first-child)?\{[^}]*\}/g)) {
    if (/position|margin/.test(m[0])) assert.ok(m.index < at, m[0].slice(0, 60));
  }
});

// ---- Subthreads moved up to Row 1 ----
const FAMILY = () => [...T('a', 'b'), { id: 'a1', title: 'A1', parent: 'a' }, { id: 'a11', title: 'A11', parent: 'a1' }, { id: 'a2', title: 'A2', parent: 'a' }, ...T('c')];
const KIN = L({ a1: 'a', a11: 'a1', a2: 'a' });

test('promote: a subthread leads a group of its own, with its descendants, where it was dropped', () => {
  for (const [to, order] of [
    [{ before: 'a' }, ['a1', 'a11', 'a', 'a2', 'b', 'c']],
    [{ before: 'c' }, ['a', 'a2', 'b', 'a1', 'a11', 'c']],
    [{ after: 'a' }, ['a', 'a2', 'a1', 'a11', 'b', 'c']],
    [{}, ['a', 'a2', 'b', 'c', 'a1', 'a11']],
    [{ before: 'gone' }, ['a', 'a2', 'b', 'c', 'a1', 'a11']],
  ]) {
    const tabs = m.promote(FAMILY(), KIN, 'a1', to);
    eq(ids(tabs), order, JSON.stringify(to));
    const lineage = m.cutPromoted(KIN, tabs);
    assert.equal(m.rootOf('a1', lineage), 'a1');
    assert.equal(m.rootOf('a11', lineage), 'a1');
    const heads = m.shown(tabs, lineage, 'a1', () => true).filter(e => e.head);
    eq(heads.map(e => [e.id, e.kids]).sort(), [['a', 1], ['a1', 1], ['b', 0], ['c', 0]]);
  }
  // Not a subthread, or not an opened tab: nothing changes.
  const tabs = FAMILY();
  assert.equal(m.promote(tabs, KIN, 'b', { before: 'a' }), tabs);
  assert.equal(m.promote(tabs, KIN, 'x', {}), tabs);
  assert.equal(KIN.get('a1'), 'a', 'the real relation is untouched');
});

test('a promoted tab acts as a main tab: shortcuts, close actions, badges; demote puts it back', () => {
  const tabs = m.promote(FAMILY(), KIN, 'a1', { before: 'b' }), lineage = m.cutPromoted(KIN, tabs);
  const entries = m.shown(tabs, lineage, 'a1', () => false);
  assert.equal(m.shortcutTarget(entries, '2'), 'a1');
  const close = (id, kind) => [...m.closing(tabs, lineage, id, kind, m.rowOrder(entries, id))].sort();
  eq(close('a', 'close'), ['a', 'a2'], 'closing the parent leaves the promoted tab');
  eq(close('a1', 'close'), ['a1', 'a11']);
  eq(close('a1', 'others'), ['a', 'a2', 'b', 'c']);
  eq(close('a1', 'right'), ['b', 'c']);
  // No tab is made for the parent when only the promoted tab is left.
  const alone = tabs.filter(t => t.id === 'a1');
  eq(ids(m.addHeads(alone, m.cutPromoted(KIN, alone), id => ({ id, title: '' }))), ['a1']);
  // A discovered copy of a promoted thread is not listed again under its parent.
  eq(ids(m.withDiscovered(tabs, lineage, [{ id: 'a1', title: '' }, { id: 'a3', title: '' }], {})).filter(x => x === 'a1'), ['a1']);
  const back = m.demote(tabs, 'a1');
  assert.ok(!back.some(t => 'promoted' in t));
  assert.equal(m.rootOf('a11', m.cutPromoted(KIN, back)), 'a');
});

test('the promotion is saved on the tab, only together with its parent', () => {
  const [t] = m.promote(FAMILY(), KIN, 'a1', { before: 'a' });
  eq(m.stored(t), { id: 'a1', title: 'A1', parent: 'a', promoted: true });
  eq(m.stored(m.stored(t)), { id: 'a1', title: 'A1', parent: 'a', promoted: true });
  eq(m.stored({ id: 'a1', title: '', promoted: true }), { id: 'a1', title: '' });
  eq(m.stored({ id: 'a1', title: '', parent: 'a', promoted: 'yes' }), { id: 'a1', title: '', parent: 'a' });
});

test('liftPlan keeps a lifted tab with its project, else between the blocks', () => {
  const h = id => ({ id }), blocks = [
    { kind: 'project', key: 'p', items: [h('a'), h('b')] }, { kind: 'tab', entry: h('u') }, { kind: 'project', key: 'q', collapsed: true, items: [h('c')] }];
  const flat = m.liftPlan(null, [h('a'), h('b')], '');
  eq([0, 1, 2].map(k => m.liftTarget(flat, k)), [{ before: 'a' }, { before: 'b' }, { after: '' }]);
  const own = m.liftPlan(blocks, [], 'p');
  assert.equal(own.project, 'p');
  eq([0, 1, 2].map(k => m.liftTarget(own, k)), [{ before: 'a' }, { before: 'b' }, { after: 'b' }]);
  eq(m.liftTarget(m.liftPlan(blocks, [], 'q'), 0), { after: 'c' });
  for (const p of ['', 'elsewhere']) {
    const top = m.liftPlan(blocks, [], p);
    eq([top.project, ...[0, 1, 2, 3].map(k => m.liftTarget(top, k))], ['', { before: 'a' }, { before: 'u' }, { before: 'c' }, { after: '' }]);
  }
  eq([-50, 50, 149, 150, 900].map(x => m.slotAt([50, 150], x)), [0, 1, 1, 2, 2]);
});

test('dragZone: up from the island means Row 1 long before it means a window', () => {
  const box = { top: 40, bottom: 78, island: 118 }, both = { lift: true, detach: true };
  const at = (y, can = both, was = '') => m.dragZone(y, box, can, was);
  eq([100, 117, 149].map(y => at(y)), ['', '', ''], 'on the island, and just below it');
  assert.equal(at(151), 'out');
  eq([77, 40, 5, -7].map(y => at(y)), ['lift', 'lift', 'lift', 'lift']);
  assert.equal(at(-9), 'out');
  // Hysteresis at the row's lower edge.
  eq([at(82), at(82, both, 'lift'), at(87, both, 'lift')], ['', 'lift', '']);
  // Without pop-out windows, up is always Row 1.
  assert.equal(at(-200, { lift: true, detach: false }), 'lift');
  // Row 1's own tabs keep their 32 px either way.
  const row = { lift: false, detach: true };
  eq([60, 9, 7].map(y => at(y, row)), ['', '', 'out']);
  assert.equal(m.dragZone(111, { top: 40, bottom: 78 }, row, ''), 'out');
});
