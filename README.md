<a href="https://github.com/BytePioneer-AI/codex-host"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <img alt="TabPond: the project name and tagline beside a screenshot of the tab bar with its subthread island open and the list of unopened subthreads, the TabPond duck, and a works-with-CodexHost badge (links to CodexHost)" src="assets/banner-light.png">
</picture></a>

<p align="center">
  <a href="https://github.com/yuanruoyu515/tabpond/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/yuanruoyu515/tabpond?style=flat-square&label=release&labelColor=24292F&color=1F6FEB"></a>
  <img alt="macOS" src="https://img.shields.io/badge/macOS-only-1F6FEB?style=flat-square&logo=apple&logoColor=white&labelColor=24292F">
  <a href="#as-a-codexhost-plugin"><img alt="CodexHost plugin" src="https://img.shields.io/badge/CodexHost-plugin-1F6FEB?style=flat-square&labelColor=24292F"></a>
  <img alt="Python 3, standard library only" src="https://img.shields.io/badge/Python_3-stdlib_only-1F6FEB?style=flat-square&logo=python&logoColor=white&labelColor=24292F">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-1F6FEB?style=flat-square&labelColor=24292F"></a>
  <a href="https://linux.do/"><img alt="LINUX DO community" src="https://img.shields.io/badge/community-LINUX_DO-1F6FEB?style=flat-square&labelColor=24292F"></a>
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> &nbsp;·&nbsp;
  <a href="#what-you-get">Features</a> &nbsp;·&nbsp;
  <a href="#troubleshooting">Troubleshooting</a> &nbsp;·&nbsp;
  <a href="AGENTS.md">Guide for AI agents</a> &nbsp;·&nbsp;
  <a href="README.zh-CN.md">简体中文</a>
</p>

<br>

**TabPond** (formerly Codex Tabs) adds a row of browser-style tabs above the chat, with each thread's agent logo on its tab: Codex, Claude Code, DeepSeek, WorkBuddy and the rest.

With four or five threads going at once, I kept scrolling the sidebar to find the one I had open a minute ago. TabPond is built primarily as a plugin for [CodexHost](https://github.com/BytePioneer-AI/codex-host) (its desktop app and Web UI), where new features land first. The Codex desktop app stays supported and updated too. Nothing in `/Applications` is modified.

> [!NOTE]
> **New in 1.13: subthreads moved into an island.** In CodexHost, a thread's delegations and handoffs used to take up a second row of tabs. Now they live in a small glass island that hangs under their parent tab and floats over the conversation, so the bar stays one row tall and the chat below doesn't move. Subthreads you haven't opened wait in a stack of agent logos at the island's left end. The island stays shut until you click the count on the parent tab. [More below](#subthreads).
>
> Dragging was rewritten too: a dropped tab settles without overshooting, a project group moves as one block, and if you grab a tab again before the others finish sliding, they carry on from where they are. In CodexHost Web, right-clicking a project group now offers **New chat in this project**. Every [release](https://github.com/yuanruoyu515/tabpond/releases/latest) carries a ready-made plugin zip and a standalone package.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-en-dark.png">
    <img alt="CodexHost with the tab bar under the conversation header. Tabs sit in three project groups, blue shop-web, orange orders-api and green docs-site. Under the Rework the checkout flow tab, whose badge reads 5, the subthread island is open: a stack of three agent logos, then the opened subthreads Write payment form tests (running) and Check the RTL layout (waiting for you)" src="assets/hero-en.png" width="900">
  </picture>
</p>

<sub>The tab bar in these screenshots is the real plugin code, running in a mock-up of CodexHost with made-up threads.</sub>

<a id="what-you-get"></a>

## <img src="assets/icons/cursor-click.svg" width="22" height="22" align="top"> What you get

<table>
  <tr>
    <td width="50%" valign="top"><img src="assets/icons/tabs.svg" width="18" height="18" align="top">&nbsp; <b>A tab per thread</b><br><sub>Open a thread and it gets a tab. <kbd>+</kbd> starts a new chat.</sub></td>
    <td width="50%" valign="top"><img src="assets/icons/keyboard.svg" width="18" height="18" align="top">&nbsp; <b>Keyboard switching</b><br><sub>Click a tab, or press <kbd>⌘1</kbd> to <kbd>⌘8</kbd>. <kbd>⌘9</kbd> jumps to the last tab.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/hand-grabbing.svg" width="18" height="18" align="top">&nbsp; <b>Drag to reorder</b><br><sub>The other tabs slide out of the way; <kbd>Esc</kbd> cancels.</sub></td>
    <td valign="top"><img src="assets/icons/list-bullets.svg" width="18" height="18" align="top">&nbsp; <b>Right-click menu</b><br><sub>Close a tab, the others, or the ones to its right. <kbd>Shift</kbd><kbd>F10</kbd> opens it from the keyboard.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/arrow-square-out.svg" width="18" height="18" align="top">&nbsp; <b>Pop a tab out</b><br><sub>Drag a tab off the bar or pick <b>Open in new window</b>. The Codex desktop app opens the thread in a new app window. In CodexHost the window shows just that thread, with no sidebar.</sub></td>
    <td valign="top"><img src="assets/icons/pulse.svg" width="18" height="18" align="top">&nbsp; <b>Status</b><br><sub>Same marks as the sidebar: a spinner while the thread runs, orange when it needs you, red on an error. A finished thread you haven't read gets a blue dot in Codex, a green one in CodexHost.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/robot.svg" width="18" height="18" align="top">&nbsp; <b>Agent logos</b><br><sub>With CodexHost, each tab shows its agent's logo. Hover for the name.</sub></td>
    <td valign="top"><img src="assets/icons/x-circle.svg" width="18" height="18" align="top">&nbsp; <b>Closing is safe</b><br><sub><kbd>×</kbd> or a middle click closes the tab only. The thread is not deleted or archived.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/dots-three-outline.svg" width="18" height="18" align="top">&nbsp; <b>Thread options</b><br><sub>Hover <b>Thread options…</b> in the tab menu and the sidebar's own menu opens beside it: rename, pin, archive and the rest. Works in the Codex desktop app and in CodexHost.</sub></td>
    <td valign="top"><img src="assets/icons/translate.svg" width="18" height="18" align="top">&nbsp; <b>Speaks your language</b><br><sub>Follows the app's language, or pick one in the settings next to <kbd>+</kbd>. 20 languages built in; anything else falls back to English.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/tree-structure.svg" width="18" height="18" align="top">&nbsp; <b>Subthread island</b><br><sub>In CodexHost, delegations and handoffs gather under their main tab. Click its count and they open in an island below it; unopened ones wait in a stack of agent logos. <kbd>⌘1</kbd>–<kbd>⌘9</kbd> never count them.</sub></td>
    <td valign="top"><img src="assets/icons/tabs.svg" width="18" height="18" align="top">&nbsp; <b>Group chats &amp; recovery</b><br><sub>Group chats get tabs with live status and <b>Group chat options…</b>. Archived or deleted tabs show a clear page with one-click unarchive.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/folders.svg" width="18" height="18" align="top">&nbsp; <b>Project groups</b><br><sub>Tabs from the same project sit together in one of nine colors. Click the name to fold the group; right-click it to recolor it, close it, or (in CodexHost Web) start a new chat in that project.</sub></td>
    <td valign="top"><img src="assets/icons/duck.svg" width="18" height="18" align="top">&nbsp; <b>Settings</b><br><sub>The duck next to <kbd>+</kbd> turns project groups, agent icons, <kbd>⌘1</kbd>–<kbd>⌘9</kbd> and drag-to-pop-out on or off, and sets the language.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/clock-counter-clockwise.svg" width="18" height="18" align="top">&nbsp; <b>Remembers your order</b><br><sub>Tab order, which islands are open and the order of subthreads inside them survive restarts.</sub></td>
    <td valign="top"><img src="assets/icons/shield-warning.svg" width="18" height="18" align="top">&nbsp; <b>App left untouched &amp; desktop-only</b><br><sub>The official signature stays intact and updates keep working. On CodexHost's phone remote, the plugin stays off automatically.</sub></td>
  </tr>
</table>

<a id="subthreads"></a>

### Subthreads

When a thread in CodexHost delegates work or hands off its context, the new threads belong to it. The bar keeps them out of the main row. The parent tab gets a count, plus a dot for the most urgent state among its subthreads, and that's all you see until you click the count.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/collapsed-en-dark.png">
    <img alt="The tab bar with the island closed: the Rework the checkout flow tab shows an orange dot and a count of 5 with a down arrow, and Paginate /orders shows a spinner and a count of 1" src="assets/collapsed-en.png" width="900">
  </picture>
</p>

Click the count and the island opens, centred under the parent tab with a short line pointing up at it. Subthreads you have opened are tabs inside it. The ones you haven't are stacked at its start: up to three bubbles, each with its agent's logo and a ring in the color of its state, then +N for the rest. Press the stack to list them all and pick one; it opens in its place in the island.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/island-en-dark.png">
    <img alt="The open island under Rework the checkout flow: the stack of three agent logos is pressed and its menu, Not opened yet (3), lists Audit CSS variable names (finished, green), Profile slow re-renders (running) and Draft migration notes; next to the stack are the opened subthreads Write payment form tests and Check the RTL layout" src="assets/island-en.png" width="760">
  </picture>
</p>

Click the count again to close the island. It also leaves when its parent leaves the main row: you fold the parent's project group, close the parent, or pop it out into a window. Opening and closing are animated, and you can reverse either one halfway.

- <kbd>⌘1</kbd>–<kbd>⌘9</kbd> count main tabs only, so opening an island never shifts them.
- Closing a subthread tab sends it back to the stack. Closing the parent closes the whole group.
- Drag a subthread inside the island to reorder it; the order is saved. Drag the parent and the island follows it.
- Drag a subthread up into the main row to keep it there as a tab of its own, or right-click it and choose **Move to main row**. **Move back under parent thread** undoes it, and so does closing the tab. CodexHost still lists it under its parent.
- <kbd>↓</kbd> and <kbd>↑</kbd> move focus between the parent tab and the island.

The Codex desktop app doesn't tell the bar which thread is whose parent, so there every thread gets an ordinary tab.

### Project groups

Turn on **Group by project** in the settings and the tabs of each project line up together in that project's color. The color comes from the project and stays the same every time; right-click the group's name to pick another of the nine. Clicking the name folds the group into a single label with its tab count and the most urgent state, so a project that is waiting on you still shows it. Your saved tab order doesn't change, and turning grouping off puts every tab back where it was.

Projects come from the sidebar: the project lists in the Codex desktop app, the workspaces in CodexHost. A thread the bar can't place stays ungrouped instead of landing in the wrong group.

In **CodexHost Web**, right-click a group name and choose **New chat in this project**. The draft opens as a tab in that group. CodexHost may reuse an existing blank draft. The command appears only when the bar can identify the workspace's New Session button in the sidebar. Clearing the **New Session** shortcut in CodexHost hides the command.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/projects-en-dark.png">
    <img alt="Three project groups in the tab bar: blue shop-web, orange orders-api, and green docs-site folded to its name with a green dot and a count of 1. The orange group's right-click menu shows nine color swatches with orange selected, then New chat in this project, Collapse group and Close group" src="assets/projects-en.png" width="900">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/settings-en-dark.png">
    <img alt="Tab bar settings, opened from the duck button next to +: switches for Group by project, Agent icons, ⌘1–⌘9 shortcuts and Drag off to pop out, all on, and Language set to Follow app" src="assets/settings-en.png" width="600">
  </picture>
</p>

### In the Codex desktop app

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/tabs-dark.png">
  <img alt="The tab bar with four agents" src="assets/tabs-light.png">
</picture>

Drag a tab and the others slide out of the way. Right-click a tab to close the rest in one go.

<p align="center">
  <img alt="A tab dragged to a new position while the other tabs move aside, then its right-click menu used to close the other tabs" src="assets/drag-reorder.gif" width="820">
</p>

Hover **Thread options…** and the sidebar's own menu opens next to it, while the tab menu stays open.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/tab-menu-en-dark.png">
  <img alt="A tab's right-click menu with close tab, close other tabs, close tabs to the right and Thread options…, and the app's thread menu open beside it with rename, pin, archive and delete" src="assets/tab-menu-en-light.png" width="820">
</picture>

### In CodexHost

The bar sits under the conversation header and follows the app's colors. Its tab menu adds **Open in new window** and **Close all tabs**, and **Thread options…** opens CodexHost's own thread menu next to it: pin, move to a section, rename, fork, copy the link, archive, delete.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/menu-en-dark.png">
    <img alt="The right-click menu of the Dark mode for settings tab: Close tab, Close other tabs, Close tabs to the right, Close all tabs, Open in new window and Thread options…, with CodexHost's thread menu open beside it: Pin, Rename, Move to section, Fork, Copy link, Archive, Delete" src="assets/menu-en.png" width="780">
  </picture>
</p>

Group chats get tabs too, with live status and **Group chat options…**. If a tab's thread was archived or deleted, the tab says so on its own page, and an archived thread comes back with one click.

On CodexHost's phone remote (mobile browsers, the PWA, the Android app, and the phone layout under 640 px) the plugin turns itself off and leaves thread switching to CodexHost's own mobile UI. In a popped-out window, **Move back to main window** sits in the conversation header, clear of its buttons and the right sidebar.

<a id="install"></a>

## <img src="assets/icons/download-simple.svg" width="22" height="22" align="top"> Install

<table>
  <tr>
    <th width="33%"><img src="assets/icons/plug.svg" width="22" height="22"><br>I use CodexHost</th>
    <th width="33%"><img src="assets/icons/package.svg" width="22" height="22"><br>I want the zip</th>
    <th width="33%"><img src="assets/icons/lightning.svg" width="22" height="22"><br>I don't use CodexHost</th>
  </tr>
  <tr>
    <td valign="top"><sub>Install <b>TabPond</b> from CodexHost's plugin market. Works in CodexHost's desktop app and Web UI, and in the Codex desktop app.</sub><br><br><a href="#as-a-codexhost-plugin">Plugin market ↓</a></td>
    <td valign="top"><sub>Download <a href="https://github.com/yuanruoyu515/tabpond/releases/latest/download/chatgpt-codex-tabs.zip"><code>chatgpt-codex-tabs.zip</code></a> and import it in CodexHost.</sub><br><br><a href="#as-a-codexhost-plugin">Import the zip ↓</a></td>
    <td valign="top"><sub>A background script adds the bar to the Codex desktop app on its own.</sub><br><br><a href="#install-without-codexhost">Standalone install ↓</a></td>
  </tr>
</table>

> [!TIP]
> **Let your AI agent do it.** [AGENTS.md](AGENTS.md) is written for coding agents: preconditions, exact commands, how to verify, and what not to touch. Paste this into Claude Code, Codex or any agent that can run shell commands:
>
> ```text
> Set up https://github.com/yuanruoyu515/tabpond on this Mac. Follow AGENTS.md in that repo and stop to ask me before restarting my desktop app.
> ```

### Before you start

| You need | Notes |
|---|---|
| A Mac | Tested on macOS 27.0.1 |
| `ChatGPT.app` (the Electron build with Codex) in `/Applications` | Tested on 26.1027.51404 and 26.1029.61003. `Codex.app` is matched too but untested |
| [CodexHost](https://github.com/BytePioneer-AI/codex-host), for the plugin | Tested on 0.17+. Not needed for the standalone install |
| `/usr/bin/python3`, for the standalone install | Run `python3 --version` in Terminal. If macOS offers to install the tools, click Install |

<a id="as-a-codexhost-plugin"></a>

### <img src="assets/icons/number-circle-one.svg" width="20" height="20" align="top"> As a CodexHost plugin

1. **From the plugin market:** open the plugin center (**Plugins** in CodexHost's desktop app and Web UI, or Settings → Plugins in the Codex desktop app), search for **TabPond** and install it.
2. **Or from a release:** download [`chatgpt-codex-tabs.zip`](https://github.com/yuanruoyu515/tabpond/releases/latest/download/chatgpt-codex-tabs.zip), then in the plugin center choose **Import plugin** and pick the zip.

That's it. Turning the plugin off removes the bar straight away. In the Codex desktop app, CodexHost has to start the app for the bar to appear; to make opening from the Dock work too, add [codexhost-auto-launch](#opening-from-the-dock-with-codexhost).

<a id="local-build"></a>

<details>
<summary><b>Popping tabs out in the CodexHost desktop app</b></summary>
<br>

In a browser, a popped-out tab opens as a popup window (if your browser blocks popups for the site, the tab stays open and a notice tells you). In the current Electron-based CodexHost desktop app (macOS and Windows), popped-out tabs open as native CodexHost windows directly, sharing your session, theme and zoom. Older pre-Electron builds of the CodexHost desktop app fall back to the plugin's small backend: a native WebKit helper on macOS (started on first pop-out, quits with the last window) or a separate Edge/Chrome app window on Windows with its own profile in the plugin's data folder.

</details>

<a id="install-without-codexhost"></a>

### <img src="assets/icons/number-circle-two.svg" width="20" height="20" align="top"> Without CodexHost (standalone)

Download [`chatgpt-codex-tabs-standalone.tar.gz`](https://github.com/yuanruoyu515/tabpond/releases/latest/download/chatgpt-codex-tabs-standalone.tar.gz) and double-click it, or clone the repository. Then in Terminal:

```bash
cd ~/Downloads/chatgpt-codex-tabs     # or cd tabpond if you cloned the repo
python3 install.py --standalone
python3 doctor.py
```

If the app is open, quit it, then open it from the Dock as usual. The window shows up, closes, and comes back a few seconds later with the tab bar. Tabs show titles only here; agent logos need CodexHost.

> [!TIP]
> **Never used Terminal?** Press <kbd>⌘</kbd><kbd>Space</kbd>, type `Terminal`, press <kbd>Return</kbd>. Paste each line and press <kbd>Return</kbd>.

`doctor.py` should print `[ok]` on every line. Anything marked `[!!]` tells you what's missing; see [Troubleshooting](#troubleshooting). Once it passes you can delete the downloaded folder: everything needed now lives in `~/Library/Application Support/chatgpt-tabs-inject/` and starts at login.

<details>
<summary><b>The same script, with CodexHost instead of the plugin</b></summary>
<br>

`python3 install.py` (no `--standalone`) installs the background script for use alongside CodexHost: CodexHost opens the app's debug port, the script only injects the bar. Start the app through CodexHost as its README describes. The plugin does the same job without a background script, so most people should pick the plugin. Run `install.py` again, with or without `--standalone`, to switch. If the plugin is on too, the script steps aside.

</details>

<details>
<summary><b>What the standalone install will and won't restart</b></summary>
<br>

When you open the app without a debug port, the injector quits that fresh launch and opens it again with one. It is careful about which launches it touches:

- It only reopens an app that launched less than 20 seconds ago. An app that has been open longer is left alone, even without the port.
- If a CodexHost launcher is running, the injector leaves the launch to CodexHost and only injects.
- If the reopened app still has no port, the injector stops reopening for 10 minutes rather than looping.

</details>

<a id="opening-from-the-dock-with-codexhost"></a>

<details>
<summary><b>Opening the Codex app from the Dock with CodexHost</b></summary>
<br>

Stock CodexHost only takes over when you start the app through CodexHost. Open ChatGPT/Codex straight from the Dock, Finder or Spotlight and the bar has nowhere to load.

My companion [codexhost-auto-launch](https://github.com/yuanruoyu515/codexhost-auto-launch) fixes that: it notices the cold start and hands it to CodexHost, and the tab bar follows. It needs macOS 13+ and Swift 6 from the Xcode Command Line Tools:

```bash
git clone https://github.com/yuanruoyu515/codexhost-auto-launch.git
cd codexhost-auto-launch
python3 install.py
```

If you installed the older helper from [codex-host#702](https://github.com/BytePioneer-AI/codex-host/pull/702), the installer migrates it. Don't combine it with the standalone install, which already handles cold starts. On each cold start the app restarts once (the window flashes briefly); that restart is CodexHost taking over.

</details>

<a id="troubleshooting"></a>

## <img src="assets/icons/stethoscope.svg" width="22" height="22" align="top"> Troubleshooting

**Plugin:** no bar in CodexHost? Check that **TabPond** is switched on in the plugin center. In the Codex desktop app, the app must have been started by CodexHost.

**Standalone script:** run `python3 doctor.py` and look at the first `[!!]` line.

| `[!!]` line | What it means | What to do |
|---|---|---|
| `Desktop app` | ChatGPT.app / Codex.app is not in `/Applications` | Install the Codex desktop app first |
| `CodexHost` | You picked the CodexHost install but CodexHost isn't there | Install CodexHost, or switch: `python3 install.py --standalone` |
| `Injector LaunchAgent` | The background script isn't running | Run `python3 install.py` again (add `--standalone` if that's your install) |
| `App started with a debug port` | The app is closed, or was opened without the port | CodexHost: quit and start it through CodexHost, or install [codexhost-auto-launch](https://github.com/yuanruoyu515/codexhost-auto-launch). Standalone: quit and open it again |
| `Tab bar injected` | The port is there but the bar isn't yet | Wait 5 seconds and run `doctor.py` again. Still failing? The app may have changed; [open an issue](https://github.com/yuanruoyu515/tabpond/issues) with the `inject.log` lines `doctor.py` prints |

## <img src="assets/icons/trash.svg" width="22" height="22" align="top"> Uninstall

**Plugin:** remove **TabPond** in CodexHost's plugin center.

**Standalone script:**

```bash
python3 uninstall.py
rm -rf ~/Library/Application\ Support/chatgpt-tabs-inject
```

A tab bar that is already on screen goes away on the next reload or app restart.

## <img src="assets/icons/warning-circle.svg" width="22" height="22" align="top"> Limits

- In the Codex desktop app, only local Codex threads get tabs. Remote hosts, cloud tasks and plain ChatGPT chats don't yet.
- **Thread options…** needs the thread's row in the sidebar. If the thread sits in a collapsed project, or has dropped out of CodexHost's Recent list, the item is greyed out.
- Group chats stay in the main window and cannot be popped out into standalone windows.
- CodexHost's phone remote (phones, PWA, Android app, `< 640 px` layout) disables the tab bar by design, leaving switching to CodexHost's own mobile UI.
- Native Subagents in CodexHost live in its right-sidebar viewer, outside the sidebar tree and `watchTree`, so they don't show up in the island.
- The subthread island needs CodexHost. The Codex desktop app doesn't report parent threads.
- Without CodexHost there are no agent logos, so tabs show titles only.
- In standalone mode, every cold start costs one extra app launch, a few seconds.
- The bar relies on the app's DOM attributes. If an update renames them, the bar stops appearing until the selectors are updated.

> [!WARNING]
> The standalone script and CodexHost both open the Codex app's debug port on `127.0.0.1`. Only this Mac can reach it, but any program running on it can connect and run code inside the app.

## <img src="assets/icons/tree-structure.svg" width="22" height="22" align="top"> How it works

<details>
<summary><b>The technical part</b></summary>
<br>

1. **One renderer, three hosts.** `src/renderer.js` is a single function. The standalone injector calls it with `{css}`, the CodexHost plugin with `{ext}` in the Codex desktop app and `{web}` in CodexHost's own UI.
2. **Codex desktop app.** The app runs with `--remote-debugging-port` bound to `127.0.0.1`; CodexHost passes the flag, or in standalone mode `inject.py` quits a fresh launch without it and reopens the app with it. `src/inject.py` (a LaunchAgent) finds the main window (`app://-/index.html`) and sends `renderer.js` and `tabs.css` over the DevTools protocol, versioned by their hash. As a CodexHost plugin, the same file runs through CodexHost's desktop extension API instead.
3. **Reading Codex.** Tabs come from the sidebar rows (`data-app-action-sidebar-thread-*`). With CodexHost, the agent logo is copied from its `data-codexhost-sidebar-agent-icon` span and cached per agent. Switching clicks the sidebar row, or falls back to the app's `open-in-main-window` message. **Thread options…** replays a right-click on that row so the app opens its native menu. It opens on hover because macOS puts a native menu under the pointer when it opens right after a click.
4. **CodexHost's own UI.** `codexhost/web.mjs` wraps the renderer into the plugin's `web` entry. The selected thread comes from `api.session`; titles, agents and thread state come from the sidebar rows' data attributes (read only) or `api.threads.watchTree`. The bar mounts into the conversation column with `api.dom.mount`.
5. **Pop-out windows.** A popped-out window loads `?session=<id>&cxTabsWindow=1`, where the plugin hides the sidebar and spans the conversation column across the window. Browsers open it with `window.open`. In current Electron builds of the CodexHost desktop app (macOS and Windows), the bar calls CodexHost's native `window.__codexhostWindows.openSession` directly. Older pre-Electron desktop builds fall back to `codexhost/backend/`: on macOS `osascript` runs `window-helper.js` (WebKit windows sharing one in-memory cookie store, signed in via `web-service-ready.json` over stdin); on Windows `browser-windows.mjs` starts Edge or Chrome with `--app=<url>`, its own profile and a DevTools port on `127.0.0.1` to focus and close windows over HTTP. In the Codex desktop app the bar sends the app's own `open-in-new-window` message.
6. **Moving back.** **Move back to main window** writes the thread to the plugin's shared settings (`api.storage`), which reach every CodexHost page, even a window in another process. The main window picks it up, adds the tab and opens it. Browser popups close themselves directly with `window.close()`. Electron session windows ask the backend to raise the local main window via `ctx.windows.showHost` and close themselves with `window.close()`. Older pre-Electron desktop shells let the backend close the helper or browser window and bring CodexHost forward.
7. **Clean exits.** The plugin changes the app's own elements only through CodexHost's data-attribute marks, and CodexHost removes the bar, the styles and the marks when the plugin is turned off.

I tried patching first: copy the app, edit `app.asar`, re-sign it ad hoc. macOS refused to launch it (spawn error 163 from restricted entitlements, then library validation failing on mixed Team IDs), and every official update would have meant doing it all again. Runtime injection skips all of that.

| Path | What it is |
|---|---|
| `src/renderer.js` | The tab bar |
| `src/tabs.css` / `src/tabs-web.css` | Its styles; the second one only for CodexHost's own UI |
| `src/inject.py` | The standalone injector, a minimal DevTools client using only the standard library |
| `codexhost/` | The CodexHost plugin: manifest, entry wrappers, icon, and the window backend |
| `build_extension.py` | Builds the plugin zip and the standalone package into `dist/` |
| `install.py` / `uninstall.py` / `doctor.py` | Register, remove and check the LaunchAgent |
| `AGENTS.md` | Setup instructions for AI agents |

</details>

## Credits

- Tab design follows [Horizontal Tabs](https://github.com/b-nnett/codexplusplus-horizontal-tabs). The code here is a separate implementation.
- Agent logos come from [CodexHost](https://github.com/BytePioneer-AI/codex-host) at runtime. The otter in the "works with CodexHost" badge is CodexHost's logo, used to point to that project. This repo is not affiliated with it.
- Section icons: [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons) (MIT).

<p align="center"><sub>Made by Ruoyu · <a href="https://www.threads.com/@realtimyry">@realtimyry on Threads</a> · <a href="LICENSE">MIT License</a></sub></p>
