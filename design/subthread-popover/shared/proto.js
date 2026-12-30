/* Prototype runtime: fake data, the mock window, Row 1, and one popover renderer per variant
   (picked by <body data-variant>). Static demo only; it shares no code with src/renderer.js. */
(() => {
  'use strict';
  const $ = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const svg = (d, w = 10) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', w); s.setAttribute('height', w); s.setAttribute('viewBox', '0 0 10 10'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
  const ICON = {
    x: '<path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    chev: '<path d="M2.5 4l2.5 2.5L7.5 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
    plus: '<path d="M5 1.5v7M1.5 5h7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    tray: '<path d="M1.5 6h2l.7 1.2h1.6L6.5 6h2M1.5 6l1-3.5h5l1 3.5v2.2h-7z" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>',
    layers: '<path d="M5 1.5L9 3.5 5 5.5 1 3.5zM1 5.6l4 2 4-2" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>',
    duck: '<path d="M3.2 3.6a1.8 1.8 0 113.4.9l1.6.3-.9 1c.5 1.6-.8 2.9-2.8 2.9C2.4 8.7 1.3 7.6 1.4 6.3c.6.3 1.4.4 2 .1-.5-.7-.5-1.8-.2-2.8z" fill="none" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/>',
  };
  const STATE_NAME = { working: '运行中', approval: '等你确认', error: '出错了', unread: '有新回复' };
  const URGENCY = { error: 4, approval: 3, working: 2, unread: 1 };

  /* ---------- data ---------- */
  const BASE_SUBS = [
    { id: 's1', title: '写拖拽回归测试', s: 'working', open: true },
    { id: 's2', title: '核对 RTL 布局', s: 'approval', open: true },
    { id: 's3', title: '修复 ⌘ 快捷键冲突', s: '', open: true, parent: 's1' },
    { id: 's4', title: '审查 CSS 变量命名', s: 'unread', open: false },
    { id: 's5', title: '生成商店截图', s: 'error', open: false },
    { id: 's6', title: '整理 1.10.2 更新说明', s: '', open: false },
    { id: 's7', title: 'Check Windows pop-out windows', s: 'working', open: false },
  ];
  const MANY = ['给 tabs.css 加注释', '对比 Safari 渲染', 'Profile drag jank', '补齐日文文案', '跑一遍 doctor.py', '清理旧存储键', 'Review keyboard map', '检查高对比度模式', '拆分 renderer 测试', '量一下浮层遮挡']
    .map((t, i) => ({ id: 'm' + i, title: t, s: ['', 'working', '', 'unread', '', 'approval', '', '', 'unread', ''][i], open: false }));
  const S = {
    theme: 'light', host: 'web', expanded: true, proj: false, rt: 'glass', states: 'all', amount: 'normal',
    active: 's1', stashOpen: false,
    tabs: [],
  };
  function buildTabs() {
    let subs = BASE_SUBS.map(o => ({ ...o }));
    if (S.amount === 'few') subs = subs.filter(o => ['s1', 's2', 's4'].includes(o.id));
    if (S.amount === 'many') subs = subs.concat(MANY.map(o => ({ ...o })));
    S.tabs = [
      { id: 't1', title: '重构标签栏拖拽', a: 'cx', proj: true, subs },
      { id: 't2', title: 'README 中文版润色', a: 'cl', proj: true, s: 'unread' },
      { id: 't3', title: '发布前检查', a: 'cx', subs: [{ id: 's8', title: '跑 node --test', s: 'approval', open: false }, { id: 's9', title: '对比截图尺寸', s: '', open: false }] },
      { id: 't4', title: 'Anchor positioning notes', a: 'gm', s: 'working' },
      { id: 't5', title: '修 Windows 托盘图标', a: 'cx' },
    ];
    if (!findSub(S.active) && !S.tabs.some(t => t.id === S.active)) S.active = 's1';
  }
  const st = o => (S.states === 'all' ? o.s || '' : '');
  function findSub(id) { for (const t of S.tabs) for (const o of t.subs || []) if (o.id === id) return { tab: t, sub: o }; return null; }
  const groupOf = id => (S.tabs.find(t => t.id === id) || (findSub(id) || {}).tab);
  const onScreenGroup = () => { const g = groupOf(S.active); return g && g.subs && g.subs.length ? g : null; };
  const urgent = list => list.map(st).filter(Boolean).sort((a, b) => URGENCY[b] - URGENCY[a])[0] || '';
  const depth = (o, subs) => (o.parent ? 1 + depth(subs.find(p => p.id === o.parent) || {}, subs) : 0);

  /* ---------- shared pieces ---------- */
  const dot = s => { const d = $('span', 'dot'); if (s) d.dataset.s = s; d.setAttribute('aria-hidden', 'true'); return d; };
  function chip(o, g, { disc = false } = {}) {
    const c = $('div', 'chip' + (disc ? ' disc' : '') + (o.id === S.active ? ' active' : '') + (o.parent ? ' nested' : ''));
    c.dataset.id = o.id; c.dataset.nav = ''; c.tabIndex = -1; c.setAttribute('role', 'tab');
    c.setAttribute('aria-selected', String(o.id === S.active));
    c.title = o.title + (st(o) ? ' · ' + STATE_NAME[st(o)] : '') + (disc ? ' · 还没打开' : '');
    c.append(dot(st(o)), $('span', 'label', o.title));
    if (!disc) { const x = $('button', 'x'); x.type = 'button'; x.tabIndex = -1; x.setAttribute('aria-label', '关闭 ' + o.title); x.append(svg(ICON.x, 9)); c.append(x); }
    c.addEventListener('click', e => { if (e.target.closest('.x')) return closeSub(o, g); openSub(o); });
    return c;
  }
  function openSub(o) { o.open = true; S.active = o.id; S.stashOpen = false; render(); focusActive(); }
  function closeSub(o, g) {
    o.open = false;
    if (S.active === o.id) { const n = g.subs.filter(x => x.open)[0]; S.active = n ? n.id : g.id; }
    render();
  }
  function stashSummary(list, max = 3) {
    const ranked = list.slice().sort((a, b) => (URGENCY[st(b)] || 0) - (URGENCY[st(a)] || 0));
    return ranked.slice(0, max);
  }
  function stashMenu(list, g, anchor, layer, { title = '还没打开的子对话' } = {}) {
    const m = $('div', 'menu'); m.setAttribute('role', 'menu');
    m.append($('div', 'mh', `${title} · ${list.length}`));
    for (const o of list) {
      const b = $('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.dataset.depth = Math.min(depth(o, g.subs), 1);
      b.append(dot(st(o)) , $('span', 'label', o.title));
      if (st(o)) b.append($('span', 'st', STATE_NAME[st(o)]));
      b.addEventListener('click', () => openSub(o));
      m.append(b);
    }
    layer.append(m);
    const lr = layer.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(ar.left - lr.left, lr.width - m.offsetWidth - 8)) + 'px';
    m.style.top = ar.bottom - lr.top + 6 + 'px';
    m.addEventListener('keydown', e => {
      const items = [...m.querySelectorAll('button')]; const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
      if (e.key === 'Escape') { e.stopPropagation(); S.stashOpen = false; render(); anchor.isConnected ? anchor.focus() : focusActive(); }
    });
    return m;
  }

  /* ---------- variants ---------- */
  // Each returns the popover element; place(pop, ctx) positions it after it is in the DOM.
  const V = {};

  // A: glass pill under the parent tab; unopened ones fold into a count capsule that expands in place.
  V.a = (g, ctx) => {
    const pop = $('div', 'pop pop-a'); pop.setAttribute('role', 'tablist'); pop.setAttribute('aria-label', g.title + ' 的子对话');
    const disc = g.subs.filter(o => !o.open), open = orderOpen(g);
    if (disc.length) {
      const b = $('button', 'stash'); b.type = 'button'; b.dataset.nav = ''; b.tabIndex = -1;
      b.setAttribute('aria-expanded', String(S.stashOpen)); b.setAttribute('aria-label', `${disc.length} 个子对话还没打开`);
      const dots = $('span', 'stash-dots'); for (const o of stashSummary(disc)) dots.append(dot(st(o) || 'idle'));
      b.append(dots, $('span', 'stash-n', S.stashOpen ? '收起' : '+' + disc.length));
      b.addEventListener('click', () => { S.stashOpen = !S.stashOpen; render(); refocus('.stash'); });
      pop.append(b);
      if (S.stashOpen) { const l = $('div', 'chips stash-list'); for (const o of disc) l.append(chip(o, g, { disc: true })); pop.append(l); }
      if (open.length) pop.append($('span', 'vsep'));
    }
    const chips = $('div', 'chips'); chips.dataset.drag = ''; for (const o of open) chips.append(chip(o, g)); pop.append(chips);
    ctx.place = () => anchorLeft(pop, ctx);
    return pop;
  };

  // B: dark "island" centered on the parent; unopened ones as a stack of initials that fans out.
  V.b = (g, ctx) => {
    const pop = $('div', 'pop pop-b'); pop.setAttribute('role', 'tablist'); pop.setAttribute('aria-label', g.title + ' 的子对话');
    const disc = g.subs.filter(o => !o.open), open = orderOpen(g);
    if (disc.length) {
      const b = $('button', 'stack'); b.type = 'button'; b.dataset.nav = ''; b.tabIndex = -1;
      b.setAttribute('aria-expanded', String(S.stashOpen)); b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-label', `${disc.length} 个子对话还没打开`);
      const shown = stashSummary(disc, 3);
      shown.forEach((o, i) => { const a = $('span', 'ava', [...o.title][0]); if (st(o)) a.dataset.s = st(o); a.style.zIndex = 5 - i; b.append(a); });
      if (disc.length > shown.length) b.append($('span', 'ava more', '+' + (disc.length - shown.length)));
      b.addEventListener('click', () => { S.stashOpen = !S.stashOpen; render(); });
      pop.append(b);
      if (open.length) pop.append($('span', 'vsep'));
    }
    const chips = $('div', 'chips'); chips.dataset.drag = ''; for (const o of open) chips.append(chip(o, g)); pop.append(chips);
    ctx.place = () => { anchorCenter(pop, ctx); if (S.stashOpen && disc.length) { const m = stashMenu(disc, g, pop.querySelector('.stack'), ctx.layer); m.querySelector('button').focus(); } };
    return pop;
  };

  // E: B's layout on A's light glass: centred on the parent, stacked initials, follows the theme.
  V.e = (g, ctx) => {
    const pop = V.b(g, ctx); pop.className = 'pop pop-e';
    const place = ctx.place;
    ctx.place = () => { place(); const p = ctx.parentRect; pop.style.setProperty('--tx', Math.max(18, Math.min(p.left + p.width / 2 - pop.offsetLeft, pop.offsetWidth - 18)) + 'px'); };
    return pop;
  };

  // C: card hanging from the parent with a notch; unopened ones in a drawer that slides down inside it.
  V.c = (g, ctx) => {
    const pop = $('div', 'pop pop-c'); pop.setAttribute('aria-label', g.title + ' 的子对话');
    const notch = $('span', 'notch'); pop.append(notch);
    const disc = g.subs.filter(o => !o.open), open = orderOpen(g);
    const top = $('div', 'c-top'); top.setAttribute('role', 'tablist');
    if (disc.length) {
      const b = $('button', 'drawer-btn'); b.type = 'button'; b.dataset.nav = ''; b.tabIndex = -1;
      b.setAttribute('aria-expanded', String(S.stashOpen)); b.setAttribute('aria-controls', 'c-drawer'); b.setAttribute('aria-label', `${disc.length} 个子对话还没打开`);
      b.append(svg(ICON.tray, 13), $('span', 'n', String(disc.length)));
      const u = urgent(disc); if (u) b.append(dot(u));
      b.addEventListener('click', () => { S.stashOpen = !S.stashOpen; render(); refocus('.drawer-btn'); });
      top.append(b);
    }
    const chips = $('div', 'chips'); chips.dataset.drag = ''; for (const o of open) chips.append(chip(o, g)); top.append(chips);
    if (!open.length) top.append($('span', 'c-empty', '都还没打开，点左边的抽屉挑一个'));
    pop.append(top);
    if (disc.length) {
      const d = $('div', 'drawer'); d.id = 'c-drawer'; d.hidden = !S.stashOpen;
      d.append($('div', 'drawer-h', '还没打开'));
      const grid = $('div', 'drawer-grid'); for (const o of disc) grid.append(chip(o, g, { disc: true }));
      d.append(grid); pop.append(d);
    }
    ctx.place = () => { anchorLeft(pop, ctx, 6); const p = ctx.parentRect; const l = pop.offsetLeft; notch.style.left = Math.max(14, Math.min(p.left + p.width / 2 - l - 7, pop.offsetWidth - 28)) + 'px'; };
    return pop;
  };

  // D: dock pinned to the content's top-left; breadcrumb back to the parent, folder for unopened ones.
  V.d = (g, ctx) => {
    const pop = $('div', 'pop pop-d'); pop.setAttribute('role', 'tablist'); pop.setAttribute('aria-label', g.title + ' 的子对话');
    const disc = g.subs.filter(o => !o.open), open = orderOpen(g);
    if (!S.expanded) {
      const b = $('button', 'mini'); b.type = 'button'; b.dataset.nav = ''; b.tabIndex = -1; b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-label', `展开 ${g.title} 的 ${g.subs.length} 个子对话`);
      b.append(svg(ICON.layers, 13), $('span', null, String(g.subs.length)));
      const u = urgent(g.subs); if (u) b.append(dot(u));
      b.addEventListener('click', () => { S.expanded = true; syncCtl(); render(); refocus('.pop [data-nav]'); });
      pop.append(b); pop.classList.add('is-mini');
      ctx.place = () => dock(pop, ctx); return pop;
    }
    const folder = $('button', 'folder'); folder.type = 'button'; folder.dataset.nav = ''; folder.tabIndex = -1;
    folder.setAttribute('aria-expanded', String(S.stashOpen)); folder.setAttribute('aria-haspopup', 'menu');
    folder.setAttribute('aria-label', disc.length ? `${disc.length} 个子对话还没打开` : '没有未打开的子对话'); folder.disabled = !disc.length;
    folder.append(svg(ICON.layers, 13)); if (disc.length) { const n = $('span', 'badge', String(disc.length)); const u = urgent(disc); if (u) n.dataset.s = u; folder.append(n); }
    folder.addEventListener('click', () => { S.stashOpen = !S.stashOpen; render(); });
    const home = $('button', 'crumb-home' + (S.active === g.id ? ' active' : '')); home.type = 'button'; home.dataset.nav = ''; home.tabIndex = -1;
    home.append($('span', 'label', g.title)); home.addEventListener('click', () => { S.active = g.id; render(); refocus('.crumb-home'); });
    const sep = $('span', 'crumb-sep'); sep.append(svg('<path d="M3.5 2l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>', 9));
    const chips = $('div', 'chips'); chips.dataset.drag = ''; for (const o of open) chips.append(chip(o, g));
    pop.append(folder, $('span', 'vsep'), home, sep, chips);
    const col = $('button', 'collapse'); col.type = 'button'; col.dataset.nav = ''; col.tabIndex = -1; col.setAttribute('aria-label', '收起子对话栏'); col.append(svg('<path d="M6.5 2.5L4 5l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>', 10));
    col.addEventListener('click', () => { S.expanded = false; syncCtl(); render(); refocus('.mini'); });
    pop.append(col);
    ctx.place = () => { dock(pop, ctx); if (S.stashOpen && disc.length) { const m = stashMenu(disc, g, folder, ctx.layer); m.querySelector('button').focus(); } };
    return pop;
  };

  function orderOpen(g) { // parents before their open children, like the sidebar
    const open = g.subs.filter(o => o.open), out = [];
    const add = p => { for (const o of open) if ((o.parent || null) === p && !out.includes(o)) { out.push(o); add(o.id); } };
    add(null); for (const o of open) if (!out.includes(o)) out.push(o);
    return out;
  }
  function anchorLeft(pop, ctx, gap = 6) {
    const p = ctx.parentRect, W = ctx.layer.clientWidth;
    pop.style.top = ctx.barBottom + gap + 'px';
    pop.style.left = Math.max(10, Math.min(p.left - 2, W - pop.offsetWidth - 10)) + 'px';
  }
  function anchorCenter(pop, ctx) {
    const p = ctx.parentRect, W = ctx.layer.clientWidth;
    pop.style.top = ctx.barBottom + 8 + 'px';
    pop.style.left = Math.max(10, Math.min(p.left + p.width / 2 - pop.offsetWidth / 2, W - pop.offsetWidth - 10)) + 'px';
  }
  function dock(pop, ctx) { pop.style.top = ctx.barBottom + 8 + 'px'; pop.style.left = '12px'; pop.style.maxWidth = ctx.layer.clientWidth - 24 + 'px'; }

  /* ---------- mock window ---------- */
  let app, conv, bar, layer, island, sideEl, headTitle;
  function mount() {
    const variant = document.body.dataset.variant;
    document.body.classList.toggle('embed', new URLSearchParams(location.search).has('embed'));
    app = $('div', 'app');
    const tb = $('div', 'titlebar'); tb.append($('i'), $('i'), $('i'), $('span', null, 'CodexHost')); app.append(tb);
    sideEl = $('nav', 'side'); app.append(sideEl);
    conv = $('section', 'conv');
    const head = $('div', 'conv-head'); headTitle = $('span'); const util = $('div', 'util'); util.append($('i'), $('i'));
    head.append(headTitle, util);
    bar = $('div', 'bar'); bar.setAttribute('role', 'tablist');
    const content = $('div', 'content'); content.innerHTML = MSGS;
    island = $('div', 'island'); island.innerHTML = '<b>12 处改动</b> · 2 个 Subagent';
    layer = $('div', 'layer');
    conv.append(head, bar, content, island, layer);
    app.append(conv);
    document.body.append(app);
    window.addEventListener('resize', () => render(true));
    document.addEventListener('pointerdown', e => { if (S.stashOpen && !e.target.closest('.pop,.menu')) { S.stashOpen = false; render(); } });
    document.addEventListener('keydown', onKey);
    window.addEventListener('message', e => { if (e.data && e.data.protoSet) { Object.assign(S, e.data.protoSet); if ('amount' in e.data.protoSet) buildTabs(); syncCtl(); render(); } });
    document.body.dataset.variant = variant;
  }
  const MSGS = `<div class="msgs">
    <div class="msg user">拖动子对话标签的时候，顺序偶尔会跳回去。帮我写个回归测试，先别改实现。</div>
    <div class="msg"><p>我先在 <code>tests/</code> 里复现：拖动第二个子对话到最前，松手后读 <code>:suborder</code>。</p>
    <pre>test('drag subthread to front keeps order', () => {
  const t = installTabs(null, { test: true });
  const order = t.reorderSub(['a', 'b', 'c'], 'b', 0);
  assert.deepEqual(order, ['b', 'a', 'c']);
});</pre></div>
    <div class="msg"><p>跑了一遍，复现了：父对话折叠再展开以后，<code>withDiscovered</code> 把还没打开的子对话排回了前面。</p><p>下一步打算只改排序，不动存储格式。你看可以吗？</p></div>
    <div class="msg user">可以，顺便看看 RTL 下会不会反过来。</div>
    <div class="msg"><p>好，我开了一个子对话专门核对 RTL，等它要权限时会停下来问你。</p></div>
  </div>`;
  function renderSide() {
    sideEl.textContent = '';
    sideEl.append($('div', 'ws', 'chatgpt-codex-tabs'));
    const row = (o, d) => { const r = $('div', 'row' + (o.id === S.active ? ' on' : '')); r.dataset.depth = d; r.append($('span', 't', o.title), dot(st(o))); r.addEventListener('click', () => { S.active = o.id; if (o.open === false) o.open = true; render(); }); sideEl.append(r); };
    for (const t of S.tabs.filter(t => t.proj)) { row(t, 0); for (const o of (t.subs || []).slice(0, 5)) row(o, 1 + depth(o, t.subs)); }
    sideEl.append($('h6', null, '其他'));
    for (const t of S.tabs.filter(t => !t.proj)) { row(t, 0); for (const o of t.subs || []) row(o, 1); }
  }
  function renderBar() {
    bar.textContent = '';
    const list = $('div', 'list'); const g = onScreenGroup();
    const mk = t => {
      const el = $('div', 'tab' + (t.id === S.active ? ' active' : '') + (g === t && t.id !== S.active ? ' anc' : ''));
      el.dataset.id = t.id; el.dataset.main = ''; el.tabIndex = t.id === (g ? g.id : S.active) ? 0 : -1; el.setAttribute('role', 'tab');
      const o = $('button', 'open'); o.type = 'button'; o.tabIndex = -1;
      const ag = $('span', 'agent', { cx: '', cl: '', gm: '' }[t.a]); ag.dataset.a = t.a;
      o.append(ag, $('span', 'label', t.title));
      if (!t.subs) o.append(dot(st(t)));
      el.append(o);
      if (t.subs && t.subs.length) {
        const k = $('button', 'kids'); k.type = 'button'; k.tabIndex = -1;
        const isOpen = g === t && S.expanded; k.setAttribute('aria-expanded', String(isOpen));
        k.setAttribute('aria-label', `${t.subs.length} 个子对话`);
        const u = urgent(t.subs); if (u) k.append(dot(u));
        k.append($('span', null, String(t.subs.length)), svg(ICON.chev, 9));
        k.addEventListener('click', e => { e.stopPropagation(); if (g !== t) { S.active = t.id; S.expanded = true; } else S.expanded = !S.expanded; S.stashOpen = false; syncCtl(); render(); });
        el.append(k);
      }
      const x = $('button', 'close'); x.type = 'button'; x.tabIndex = -1; x.setAttribute('aria-label', '关闭'); x.append(svg(ICON.x, 9)); el.append(x);
      el.addEventListener('click', e => { if (e.target.closest('.kids,.close')) return; S.active = t.id; S.stashOpen = false; render(); });
      return el;
    };
    if (S.proj) {
      const pg = $('div', 'pg'); pg.append($('span', 'pg-head', 'codex-tabs'));
      for (const t of S.tabs.filter(t => t.proj)) pg.append(mk(t));
      list.append(pg);
      for (const t of S.tabs.filter(t => !t.proj)) list.append(mk(t));
    } else for (const t of S.tabs) list.append(mk(t));
    const acts = $('div', 'acts');
    const set = $('button'); set.type = 'button'; set.setAttribute('aria-label', '设置'); set.append(svg(ICON.duck, 15));
    const add = $('button'); add.type = 'button'; add.setAttribute('aria-label', '新对话'); add.append(svg(ICON.plus, 12));
    acts.append(set, add);
    bar.append(list, acts);
  }
  let lastGroupKey = '';
  function render(noAnim) {
    const r = document.documentElement;
    r.dataset.theme = S.theme; r.dataset.host = S.host; r.dataset.rt = S.rt;
    renderSide(); renderBar();
    const g = onScreenGroup(); const cur = findSub(S.active);
    r.dataset.proj = String(!!(S.proj && g && g.proj));
    headTitle.textContent = cur ? cur.sub.title : (S.tabs.find(t => t.id === S.active) || {}).title || '';
    layer.textContent = '';
    const show = g && (S.expanded || document.body.dataset.variant === 'd');
    if (show) {
      const ctx = { layer };
      const pop = V[document.body.dataset.variant](g, ctx);
      layer.append(pop);
      const lr = layer.getBoundingClientRect(), pt = bar.querySelector(`.tab[data-id="${g.id}"]`).getBoundingClientRect();
      ctx.parentRect = { left: pt.left - lr.left, width: pt.width }; ctx.barBottom = bar.getBoundingClientRect().bottom - lr.top;
      ctx.place();
      const key = g.id + S.expanded;
      if (!noAnim && key !== lastGroupKey) pop.classList.add('pop-enter');
      lastGroupKey = key;
      island.style.setProperty('--island-top', ctx.barBottom + (pop.offsetTop + pop.offsetHeight - ctx.barBottom > 60 ? 64 : 52) + 'px');
      wireDrag(pop);
      // roving tabindex: one stop per popover
      const navs = [...pop.querySelectorAll('[data-nav]')]; const act = navs.find(n => n.classList.contains('active')) || navs[0]; if (act) act.tabIndex = 0;
    } else { lastGroupKey = ''; island.style.removeProperty('--island-top'); }
  }
  const focusActive = () => { const a = layer.querySelector('.chip.active') || bar.querySelector('.tab.active'); if (a) a.focus({ preventScroll: true }); };
  const refocus = sel => { const e = document.querySelector(sel); if (e) e.focus({ preventScroll: true }); };

  /* ---------- keyboard: ←/→ within a row, ↓ from the parent into the popover, ↑ back, Esc closes ---------- */
  function onKey(e) {
    const t = document.activeElement; if (!t) return;
    const inPop = t.closest && t.closest('.pop'); const tab = t.closest && t.closest('.tab[data-main]');
    if (inPop && !t.closest('.menu')) {
      const navs = [...inPop.querySelectorAll('[data-nav]:not([disabled])')].filter(n => n.offsetParent); const i = navs.indexOf(t.closest('[data-nav]'));
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = navs[(i + (e.key === 'ArrowRight' ? 1 : -1) + navs.length) % navs.length]; navs.forEach(x => x.tabIndex = -1); n.tabIndex = 0; n.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); const g = onScreenGroup(); refocus(`.tab[data-id="${g.id}"]`); }
      else if (e.key === 'Enter' || e.key === ' ') { if (t.classList.contains('chip')) { e.preventDefault(); t.click(); } }
      else if (e.key === 'Escape') { e.preventDefault(); if (S.stashOpen) { S.stashOpen = false; render(); } else { const g = onScreenGroup(); S.expanded = false; syncCtl(); render(); refocus(`.tab[data-id="${g.id}"]`); } }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && t.classList.contains('chip') && !t.classList.contains('disc')) { const f = findSub(t.dataset.id); closeSub(f.sub, f.tab); focusActive(); }
    } else if (tab) {
      const tabs = [...bar.querySelectorAll('.tab[data-main]')]; const i = tabs.indexOf(tab);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; tabs.forEach(x => x.tabIndex = -1); n.tabIndex = 0; n.focus(); }
      else if (e.key === 'ArrowDown') { const p = layer.querySelector('.pop'); if (p) { e.preventDefault(); const n = p.querySelector('[data-nav][tabindex="0"]') || p.querySelector('[data-nav]'); n && n.focus(); } }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tab.click(); }
    }
  }

  /* ---------- drag to reorder chips among siblings (same row, same shown parent) ---------- */
  function wireDrag(pop) {
    for (const row of pop.querySelectorAll('[data-drag]')) {
      row.addEventListener('pointerdown', e => {
        const c = e.target.closest('.chip'); if (!c || e.button !== 0 || e.target.closest('.x')) return;
        const x0 = e.clientX; let moved = false;
        const sib = el => { const a = findSub(el.dataset.id), b = findSub(c.dataset.id); return a && b && (a.sub.parent || '') === (b.sub.parent || ''); };
        const move = ev => {
          if (!moved && Math.abs(ev.clientX - x0) < 5) return;
          if (!moved) { moved = true; c.classList.add('lifted'); c.setPointerCapture(e.pointerId); }
          for (const o of [...row.children]) {
            if (o === c || !sib(o)) continue; const r = o.getBoundingClientRect(), mid = r.left + r.width / 2;
            const before = c.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_PRECEDING;
            if (before && ev.clientX < mid) { row.insertBefore(c, o); break; }
            if (!before && ev.clientX > mid) { row.insertBefore(c, o.nextSibling); break; }
          }
        };
        const up = () => {
          row.removeEventListener('pointermove', move); row.removeEventListener('pointerup', up); row.removeEventListener('pointercancel', up);
          if (!moved) return; c.classList.remove('lifted');
          const g = findSub(c.dataset.id).tab; const ids = [...row.children].map(n => n.dataset.id);
          g.subs.sort((a, b) => { const ia = ids.indexOf(a.id), ib = ids.indexOf(b.id); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
          const eat = ev2 => { ev2.stopPropagation(); }; c.addEventListener('click', eat, { capture: true, once: true });
          setTimeout(() => { c.removeEventListener('click', eat, { capture: true }); render(true); }, 0);
        };
        row.addEventListener('pointermove', move); row.addEventListener('pointerup', up); row.addEventListener('pointercancel', up);
      });
    }
  }

  /* ---------- control strip ---------- */
  const CTL = [
    ['theme', '外观', [['light', '浅色'], ['dark', '深色']]],
    ['host', '宿主', [['web', 'Web（浏览器）'], ['desktop', 'CodexHost 桌面版']]],
    ['expanded', '子对话栏', [[true, '展开'], [false, '收起']]],
    ['states', '状态点', [['all', '有状态'], ['none', '全部空闲']]],
    ['amount', '数量', [['few', '少'], ['normal', '常规'], ['many', '很多']]],
    ['proj', '项目组', [[false, '关'], [true, '开']]],
    ['rt', '透明度', [['glass', '毛玻璃'], ['solid', '减少透明度']]],
  ];
  let ctlEl;
  function buildCtl() {
    ctlEl = $('div', 'ctl');
    const name = $('span', 'name', document.title.split('·')[0].trim()); name.append($('small', null, document.body.dataset.tagline || '')); ctlEl.append(name);
    for (const [k, label, opts] of CTL) {
      const seg = $('div', 'seg'); seg.append($('span', null, label)); const box = $('div', 'opts');
      for (const [v, t] of opts) { const b = $('button', null, t); b.type = 'button'; b.dataset.k = k; b.dataset.v = JSON.stringify(v); b.addEventListener('click', () => { S[k] = v; S.stashOpen = false; if (k === 'amount') buildTabs(); syncCtl(); render(); }); box.append(b); }
      seg.append(box); ctlEl.append(seg);
    }
    ctlEl.append($('span', 'hint', '点父标签上的数字展开或收起 · 键盘 ↓ ↑ ← → Esc · 拖动子标签排序'));
    document.body.prepend(ctlEl);
  }
  function syncCtl() { if (!ctlEl) return; for (const b of ctlEl.querySelectorAll('button[data-k]')) b.setAttribute('aria-pressed', String(JSON.stringify(S[b.dataset.k]) === b.dataset.v)); }

  const q = new URLSearchParams(location.search);
  for (const [k, , opts] of CTL) if (q.has(k)) { const v = opts.map(o => o[0]).find(v => String(v) === q.get(k)); if (v !== undefined) S[k] = v; }
  if (q.has('stash')) S.stashOpen = true;
  if (q.has('active')) S.active = q.get('active');
  buildTabs(); buildCtl(); mount(); syncCtl(); render();
})();
