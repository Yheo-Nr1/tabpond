// Mock CodexHost Web host for the marketing screenshots. The tab bar is the real src/renderer.js in
// `web` mode; this file only plays the host: sidebar rows, the active session, and the extension API.
(async () => {
  'use strict';
  const q = new URLSearchParams(location.search);
  const zh = q.get('lang') === 'zh', dark = q.get('theme') === 'dark', scene = q.get('scene') || 'hero';
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  if (dark) document.body.setAttribute('data-ds-dark-theme', '');
  const L = (en, cn) => (zh ? cn : en);

  // Harness logos, served from the installed CodexHost app (server.mjs maps /chapp/).
  const HARNESS = {
    codex: ['Codex', '/chapp/web/codex.png'],
    'claude-code': ['Claude Code', '/chapp/plugins/claude-code/assets/icon.svg'],
    'deepseek-harness': ['DeepSeek Harness', '/chapp/plugins/deepseek-harness/assets/icon.svg'],
    grok: ['Grok', '/chapp/plugins/grok/assets/icon.svg'],
    workbuddy: ['WorkBuddy', '/chapp/plugins/workbuddy/assets/icon.svg'],
  };

  // Workspaces and threads. status: ongoing (spinner), warning (needs you), done (unread finish), '' idle.
  const WS = [
    { id: 'ws-shop', name: 'shop-web' },
    { id: 'ws-api', name: 'orders-api' },
    { id: 'ws-docs', name: 'docs-site' },
  ];
  const T = [
    { id: 't1', ws: 'ws-shop', h: 'codex', s: '', time: L('2m', '2 分钟'), title: L('Rework the checkout flow', '重做结账流程') },
    { id: 's1', ws: 'ws-shop', h: 'claude-code', s: 'ongoing', p: 't1', title: L('Write payment form tests', '写支付表单测试') },
    { id: 's2', ws: 'ws-shop', h: 'codex', s: 'warning', p: 't1', title: L('Check the RTL layout', '核对 RTL 布局') },
    { id: 's3', ws: 'ws-shop', h: 'deepseek-harness', s: 'done', p: 't1', title: L('Audit CSS variable names', '审查 CSS 变量命名') },
    { id: 's4', ws: 'ws-shop', h: 'grok', s: 'ongoing', p: 't1', title: L('Profile slow re-renders', '排查多余的重渲染') },
    { id: 's5', ws: 'ws-shop', h: 'workbuddy', s: '', p: 't1', title: L('Draft migration notes', '起草迁移说明') },
    { id: 't2', ws: 'ws-shop', h: 'claude-code', s: 'done', time: L('1h', '1 小时'), title: L('Dark mode for settings', '设置页深色模式') },
    { id: 't3', ws: 'ws-api', h: 'codex', s: 'warning', time: L('5m', '5 分钟'), title: L('Paginate /orders', '给 /orders 加分页') },
    { id: 's6', ws: 'ws-api', h: 'claude-code', s: 'ongoing', p: 't3', title: L('Load-test the new endpoint', '压测新接口') },
    { id: 't4', ws: 'ws-api', h: 'deepseek-harness', s: '', time: L('3h', '3 小时'), title: L('Rate-limit middleware', '限流中间件') },
    { id: 't5', ws: 'ws-docs', h: 'workbuddy', s: 'done', time: L('1d', '1 天'), title: L('Update the install guide', '更新安装文档') },
  ];
  const byId = id => T.find(t => t.id === id);

  const SCENES = {
    hero: { active: 's1', tabs: ['t1', 's1', 's2', 't2', 't3', 't5'], groups: { t1: true } },
    collapsed: { active: 't1', tabs: ['t1', 's1', 's2', 't2', 't3', 't5'], groups: {} },
    projects: { active: 't3', tabs: ['t1', 's1', 's2', 't2', 't3', 't5'], groups: {}, folded: { 'ws-docs': true } },
    menu: { active: 't2', tabs: ['t1', 's1', 's2', 't2', 't3', 't5'], groups: {} },
    settings: { active: 't1', tabs: ['t1', 's1', 's2', 't2', 't3', 't5'], groups: {} },
  };
  const S = SCENES[scene] || SCENES.hero;
  const flat = q.get('flat') === '1';
  let active = S.active;

  // Fresh saved state for the scene, written before the renderer reads it.
  const K = 'ruoyu-horizontal-tabs:v1';
  try {
    localStorage.clear();
    localStorage.setItem(K, JSON.stringify(S.tabs.map(id => ({ id, title: byId(id).title, agent: byId(id).h, ...(byId(id).p ? { parent: byId(id).p } : {}) }))));
    localStorage.setItem(K + ':groups', JSON.stringify(S.groups));
    localStorage.setItem(K + ':prefs', JSON.stringify({ groupByProject: !flat, showAgentIcons: true, shortcuts: true, dragToPopout: true, language: 'auto' }));
    localStorage.setItem(K + ':project-colors', JSON.stringify({ 'ws-shop': 'blue', 'ws-api': 'orange', 'ws-docs': 'green' }));
    localStorage.setItem(K + ':projects', JSON.stringify(S.folded || {}));
  } catch {}

  // ---------- sidebar ----------
  const ICON = {
    edit: '<path d="M3 13h3l7-7-3-3-7 7z"/>', group: '<circle cx="6" cy="6" r="2.2"/><circle cx="11.5" cy="7" r="1.8"/><path d="M2.5 13c.6-2.2 2-3.2 3.5-3.2S9 10.8 9.6 13M10 10.2c1.6-.4 3 .5 3.5 2.3"/>',
    plug: '<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>',
    gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M3.6 12.4l1.3-1.3M11.1 4.9l1.3-1.3"/>',
    folder: '<path d="M2 4.5h4l1.3 1.5H14v6.5H2z"/>', plus: '<path d="M8 3.5v9M3.5 8h9"/>',
  };
  const svg = d => `<svg viewBox="0 0 16 16">${d}</svg>`;
  const side = document.querySelector('[data-cx-region="sidebar"]');
  function drawSidebar() {
    let h = `<div class="brand">codex <b>HOST</b></div>
      <div class="nav">${svg(ICON.edit)}${L('New session', '新会话')}</div>
      <div class="nav">${svg(ICON.group)}${L('Group chats', '群聊')}</div>
      <div class="nav">${svg(ICON.plug)}${L('Plugins', '插件')}</div>
      <div class="section">${L('Sessions', '会话')}</div>`;
    for (const w of WS) {
      h += `<div data-sidebar-group="${w.id}"><div data-workspace-drag-row="${w.id}" data-row-key="workspace:${w.id}">`
        + `<span class="ws-name"><span>${w.name}</span></span><button type="button" aria-label="${L('New session', '新会话')}" aria-keyshortcuts="Meta+Alt+N">${svg(ICON.plus)}</button></div>`;
      const top = T.filter(t => t.ws === w.id && !t.p);
      for (const t of top) {
        const kids = T.filter(k => k.p === t.id);
        h += row(t, 0, kids.length ? 'true' : null);
        for (const k of kids) h += row(k, 1, null);
      }
      h += '</div>';
    }
    h += `<div class="nav foot">${svg(ICON.gear)}${L('Settings', '设置')}</div>`;
    side.innerHTML = h;
  }
  function row(t, depth, expanded) {
    const status = t.s ? `<span class="st" data-session-status="${t.s}"></span>` : `<span class="time">${t.time || ''}</span>`;
    return `<div class="row" data-row-key="session:${t.id}" data-thread-depth="${depth}"${t.p ? ` data-thread-parent="${t.p}"` : ''}${expanded ? ` aria-expanded="${expanded}"` : ''}${t.id === active ? ' aria-current="true"' : ''}>`
      + `<img data-harness-id="${t.h}" src="${HARNESS[t.h][1]}" alt=""><span data-session-title>${t.title}</span>${status}</div>`;
  }
  side.addEventListener('click', e => {
    const r = e.target.closest('[data-row-key^="session:"]');
    if (r) open(r.getAttribute('data-row-key').slice(8));
  });

  // CodexHost's own thread menu, opened by a contextmenu event on a sidebar row (Thread options… replays one).
  let hostMenu = null;
  side.addEventListener('contextmenu', e => {
    if (!e.target.closest('[data-row-key^="session:"]')) return;
    e.preventDefault();
    hostMenu?.remove();
    const items = [
      ['<path d="M5 2.5h6l-1 4 2 2H4l2-2z M8 8.5V14"/>', L('Pin', '置顶')],
      [ICON.edit, L('Rename', '重命名'), '⌥⌘R'],
      ['<path d="M2.5 4h11M2.5 8h11M2.5 12h7"/>', L('Move to section', '移到分区')],
      null,
      ['<circle cx="4.5" cy="3.5" r="1.5"/><circle cx="11.5" cy="3.5" r="1.5"/><circle cx="8" cy="12.5" r="1.5"/><path d="M4.5 5v1.5c0 1.5 1 2.3 3.5 2.3s3.5-.8 3.5-2.3V5M8 9v2"/>', L('Fork', '分叉')],
      ['<path d="M6.5 9.5l3-3M7 4.5l1.5-1.5a2.5 2.5 0 013.5 3.5L10.5 8M9 11.5L7.5 13A2.5 2.5 0 014 9.5L5.5 8"/>', L('Copy link', '复制链接')],
      null,
      ['<rect x="2.5" y="3" width="11" height="3" rx=".8"/><path d="M3.5 6v7h9V6M6.5 9h3"/>', L('Archive', '归档'), '⇧⌘A'],
      ['<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9"/>', L('Delete', '删除'), '', 'danger'],
    ];
    hostMenu = document.createElement('div'); hostMenu.className = 'hostmenu'; hostMenu.setAttribute('role', 'menu');
    hostMenu.innerHTML = items.map(i => (i ? `<div class="${i[3] || ''}">${svg(i[0])}${i[1]}${i[2] ? `<span>${i[2]}</span>` : ''}</div>` : '<hr>')).join('');
    document.body.append(hostMenu);
    hostMenu.style.left = Math.min(e.clientX, innerWidth - hostMenu.offsetWidth - 8) + 'px';
    hostMenu.style.top = Math.min(e.clientY, innerHeight - hostMenu.offsetHeight - 8) + 'px';
  });

  // ---------- conversation ----------
  const CHATS = {
    t1: L(
      `<div class="me">Rework the checkout flow so the address, shipping and payment steps fit on one page.</div>
       <p>I split the work into five subthreads: payment tests, the RTL check, a CSS naming audit, re-render profiling and migration notes. They show up under this tab.</p>
       <p>The new layout is in <code>CheckoutPage.tsx</code>. The old step router stays behind a flag until the tests pass.</p>`,
      `<div class="me">重做结账流程，把地址、配送和支付放到一页里。</div>
       <p>我拆成了五个子对话：支付测试、RTL 核对、CSS 命名审查、重渲染排查和迁移说明，都挂在这个标签下面。</p>
       <p>新布局在 <code>CheckoutPage.tsx</code>。测试通过之前，旧的分步路由先放在开关后面。</p>`),
    t2: L(
      `<div class="me">The settings page ignores dark mode. Make it follow the system setting.</div>
       <p>Fixed. The page hard-coded <code>#fff</code> in three places; they now use the theme tokens.</p>
       <ul><li><code>SettingsLayout.css</code>: background and borders</li><li><code>Toggle.tsx</code>: the track color</li></ul>
       <p>Screenshots in both themes are attached to the PR.</p>`,
      `<div class="me">设置页不跟随深色模式，改成跟系统设置走。</div>
       <p>改好了。页面里有三处写死了 <code>#fff</code>，现在都换成了主题变量。</p>
       <ul><li><code>SettingsLayout.css</code>：背景和边框</li><li><code>Toggle.tsx</code>：开关轨道的颜色</li></ul>
       <p>浅色和深色的截图都附在 PR 里了。</p>`),
    s1: L(
      `<div class="me">Cover the new payment form: card number, expiry and the error states. Don't touch the form itself.</div>
       <p>Done with the happy path. Three cases so far:</p>
       <pre>test('rejects an expired card', async () => {
  await fill(form, { number: VISA, expiry: '01/24' });
  expect(await submit(form)).toMatchObject({ error: 'expired' });
});</pre>
       <p>Running the suite now. The CVC field still has no test for pasted values with spaces; I'll add that next.</p>`,
      `<div class="me">给新的支付表单补测试：卡号、有效期和各种出错状态。表单本身别改。</div>
       <p>正常流程写完了，目前三条：</p>
       <pre>test('拒绝过期的卡', async () => {
  await fill(form, { number: VISA, expiry: '01/24' });
  expect(await submit(form)).toMatchObject({ error: 'expired' });
});</pre>
       <p>正在跑整套测试。CVC 输入框粘贴带空格的值还没覆盖，下一条补上。</p>`),
    t3: L(
      `<div class="me">Add cursor pagination to GET /orders. Keep the old offset params working for a release.</div>
       <p>Plan: return <code>next_cursor</code> from the last row's <code>(created_at, id)</code>, and map <code>offset</code> to a cursor on the way in.</p>
       <p>This changes the response shape for clients that read <code>total</code>. Should I keep <code>total</code> as an estimate, or drop it?</p>`,
      `<div class="me">给 GET /orders 加游标分页，旧的 offset 参数再保留一个版本。</div>
       <p>思路：用最后一行的 <code>(created_at, id)</code> 生成 <code>next_cursor</code>，传进来的 <code>offset</code> 先换算成游标。</p>
       <p>这样读 <code>total</code> 的客户端会受影响。<code>total</code> 改成估算值保留，还是直接去掉？</p>`),
  };
  const chatFor = id => CHATS[id] || L(
    `<div class="me">${byId(id).title}.</div><p>On it. I'll read the relevant files first and come back with a short plan before changing anything.</p>`,
    `<div class="me">${byId(id).title}。</div><p>收到。我先读一下相关文件，改动之前给你一个简短的计划。</p>`);
  function drawConversation() {
    const t = byId(active), w = WS.find(x => x.id === t.ws);
    document.querySelector('.crumb .ws').textContent = w.name;
    document.querySelector('.crumb .ttl').textContent = t.title;
    document.querySelector('.thread').innerHTML = chatFor(active);
    document.querySelector('.composer .ph').textContent = L('Message, / for commands, @ for files', '发消息，/ 调用指令，@ 引用文件');
    document.querySelector('.composer .mode').textContent = L('Auto mode', '自动模式');
    document.querySelector('.composer .model').textContent = HARNESS[t.h][0];
  }

  // ---------- extension API stub ----------
  const sessionListeners = new Set(), storageListeners = new Set();
  function open(id) {
    if (!byId(id)) return;
    active = id; hostMenu?.remove(); hostMenu = null;
    drawSidebar(); drawConversation();
    for (const f of sessionListeners) f();
  }
  document.addEventListener('pointerdown', e => { if (hostMenu && !hostMenu.contains(e.target)) { hostMenu.remove(); hostMenu = null; } }, true);
  const MARK = 'data-cx-ext-chatgpt-codex-tabs-';
  const api = {
    signal: new AbortController().signal,
    session: {
      getActive: () => { const t = byId(active); return { id: t.id, title: t.title, workspaceId: t.ws, cwd: '/Users/demo/' + WS.find(w => w.id === t.ws).name, isBlank: false, running: t.s === 'ongoing' }; },
      onChange: f => { sessionListeners.add(f); return () => sessionListeners.delete(f); },
    },
    navigate: { openThread: async id => open(id) },
    harnesses: { describe: k => (HARNESS[k] ? { name: HARNESS[k][0], icon: HARNESS[k][1] } : null) },
    storage: { set: async () => {}, onChange: f => { storageListeners.add(f); return () => storageListeners.delete(f); } },
    backend: { invoke: () => Promise.reject(new Error('no backend')) },
    dom: {
      mount(parent, where) {
        const c = document.createElement('div');
        if (where === 'prepend') parent.prepend(c); else parent.append(c);
        return { container: c, dispose: () => c.remove() };
      },
      mark: (el, name) => el.setAttribute(MARK + name, ''),
      unmark: (el, name) => el.removeAttribute(MARK + name),
    },
  };

  drawSidebar(); drawConversation();
  const source = await (await fetch('/src/renderer.js')).text();
  // The renderer is one function expression, as CodexHost's build wraps it.
  const installTabs = (0, eval)(source);
  installTabs(() => {}, { web: api });
  window.__mock = { open, scene };
})();
