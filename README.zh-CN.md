<a href="https://github.com/BytePioneer-AI/codex-host"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <img alt="TabPond（鸭塘标签）：项目名和一句介绍，旁边是标签栏的截图，子对话小岛开着，还没打开的子对话列表也展开了；另有 TabPond 小鸭子和 works with CodexHost 徽章（点击打开 CodexHost）" src="assets/banner-light.png">
</picture></a>

<p align="center">
  <a href="https://github.com/yuanruoyu515/tabpond/releases/latest"><img alt="最新版本" src="https://img.shields.io/github/v/release/yuanruoyu515/tabpond?style=flat-square&label=release&labelColor=24292F&color=1F6FEB"></a>
  <img alt="macOS" src="https://img.shields.io/badge/macOS-only-1F6FEB?style=flat-square&logo=apple&logoColor=white&labelColor=24292F">
  <a href="#装成-codexhost-插件"><img alt="CodexHost 插件" src="https://img.shields.io/badge/CodexHost-plugin-1F6FEB?style=flat-square&labelColor=24292F"></a>
  <img alt="Python 3，只用标准库" src="https://img.shields.io/badge/Python_3-stdlib_only-1F6FEB?style=flat-square&logo=python&logoColor=white&labelColor=24292F">
  <a href="LICENSE"><img alt="MIT 许可" src="https://img.shields.io/badge/license-MIT-1F6FEB?style=flat-square&labelColor=24292F"></a>
  <a href="https://linux.do/"><img alt="LINUX DO 社区" src="https://img.shields.io/badge/community-LINUX_DO-1F6FEB?style=flat-square&labelColor=24292F"></a>
</p>

<p align="center">
  <a href="#安装"><b>安装</b></a> &nbsp;·&nbsp;
  <a href="#功能">功能</a> &nbsp;·&nbsp;
  <a href="#排查">排查</a> &nbsp;·&nbsp;
  <a href="AGENTS.md">给 AI Agent 的配置说明</a> &nbsp;·&nbsp;
  <a href="README.md">English</a>
</p>

<br>

**鸭塘标签**（TabPond，原名 Codex 标签栏 / Codex Tabs）在对话上方加了一排浏览器那样的标签，每个标签上带着这个对话的 Agent logo：Codex、Claude Code、DeepSeek、WorkBuddy 等等。

同时开着四五个对话的时候，我老是在侧栏里上下翻，找一分钟前还开着的那个。它现在以 [CodexHost](https://github.com/BytePioneer-AI/codex-host) 插件为主，新功能都先做在 CodexHost（桌面版和网页版）里；Codex 桌面版照常可用并保持更新。`/Applications` 里的东西一样都不改。

> [!NOTE]
> **1.13 新功能：子对话搬进了小岛。**以前在 CodexHost 里，一个对话委派出去或交接出去的子对话，会在标签栏下面多占一整行。现在它们收在一个毛玻璃小岛里：小岛挂在父标签正下方，浮在对话上面，标签栏始终只有一行高，下面的对话也不会被往下推。还没打开的子对话，在小岛左端叠成一摞 Agent 头像。不点父标签上的数字，小岛就不出来。[详见下文](#子对话)。
>
> 拖动也重写了：松手时标签直接落位，不会冲过头；项目组整组一起移动；其他标签还没滑完时再抓一个标签，它们会从当前位置接着滑。CodexHost 网页版里，右键项目组多了「在此项目中新建对话」。每个 [Release](https://github.com/yuanruoyu515/tabpond/releases/latest) 都附带插件 zip 和独立安装包。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-zh-dark.png">
    <img alt="CodexHost 里的标签栏，在对话标题下面。标签分成三个项目组：蓝色 shop-web、橙色 orders-api、绿色 docs-site。「重做结账流程」标签上的数字是 5，它下面的子对话小岛开着：左边叠着三个 Agent 头像，右边是已经打开的两个子对话，「写支付表单测试」（运行中）和「核对 RTL 布局」（等你处理）" src="assets/hero-zh.png" width="900">
  </picture>
</p>

<sub>截图里的标签栏是真实的插件代码，跑在一个模拟的 CodexHost 页面里，对话都是编的。</sub>

<a id="功能"></a>

## <img src="assets/icons/cursor-click.svg" width="22" height="22" align="top"> 功能

<table>
  <tr>
    <td width="50%" valign="top"><img src="assets/icons/tabs.svg" width="18" height="18" align="top">&nbsp; <b>一个对话一个标签</b><br><sub>打开一个对话，它就有了自己的标签。<kbd>+</kbd> 新建对话。</sub></td>
    <td width="50%" valign="top"><img src="assets/icons/keyboard.svg" width="18" height="18" align="top">&nbsp; <b>键盘切换</b><br><sub>点标签，或者按 <kbd>⌘1</kbd> 到 <kbd>⌘8</kbd>。<kbd>⌘9</kbd> 跳到最后一个。</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/hand-grabbing.svg" width="18" height="18" align="top">&nbsp; <b>拖动排序</b><br><sub>其他标签会自动让开；按 <kbd>Esc</kbd> 取消。</sub></td>
    <td valign="top"><img src="assets/icons/list-bullets.svg" width="18" height="18" align="top">&nbsp; <b>右键菜单</b><br><sub>关闭这个标签、其他标签或右侧标签。键盘上按 <kbd>Shift</kbd><kbd>F10</kbd> 也能打开。</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/arrow-square-out.svg" width="18" height="18" align="top">&nbsp; <b>拆成独立窗口</b><br><sub>把标签拖出标签栏，或者右键选「在新窗口中打开」。Codex 桌面版会在一个新的 App 窗口里打开这个对话；CodexHost 里的新窗口只显示这一个对话，没有侧栏。</sub></td>
    <td valign="top"><img src="assets/icons/pulse.svg" width="18" height="18" align="top">&nbsp; <b>状态</b><br><sub>和侧栏一样：运行中转圈，等你处理是橙点，出错是红点。跑完还没看的对话，Codex 里是蓝点，CodexHost 里是绿点。</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/robot.svg" width="18" height="18" align="top">&nbsp; <b>Agent logo</b><br><sub>装了 CodexHost，每个标签都带 Agent 的 logo，鼠标停上去能看到名字。</sub></td>
    <td valign="top"><img src="assets/icons/x-circle.svg" width="18" height="18" align="top">&nbsp; <b>放心关</b><br><sub>点 <kbd>×</kbd> 或中键只关标签，对话不会被删除或归档。</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/dots-three-outline.svg" width="18" height="18" align="top">&nbsp; <b>对话选项</b><br><sub>鼠标移到标签菜单的「对话选项…」上，侧栏原本的菜单会在旁边弹出：重命名、置顶、归档都在里面。Codex 桌面版和 CodexHost 里都能用。</sub></td>
    <td valign="top"><img src="assets/icons/translate.svg" width="18" height="18" align="top">&nbsp; <b>跟随语言</b><br><sub>界面语言跟着 App 设置走，也可以在 <kbd>+</kbd> 旁边的设置里单独选。内置 20 种语言，其他语言显示英文。</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/tree-structure.svg" width="18" height="18" align="top">&nbsp; <b>子对话小岛</b><br><sub>CodexHost 里委派和交接出来的子对话归在主标签下。点主标签上的数字，它们在下方的小岛里展开；没打开的叠成一摞 Agent 头像。<kbd>⌘1</kbd>–<kbd>⌘9</kbd> 不算它们。</sub></td>
    <td valign="top"><img src="assets/icons/tabs.svg" width="18" height="18" align="top">&nbsp; <b>群聊标签与归档恢复</b><br><sub>群聊也有标签、实时状态和「群聊选项…」。已归档或已删除的标签会显示说明页，归档对话点一下即可恢复。</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/folders.svg" width="18" height="18" align="top">&nbsp; <b>按项目分组</b><br><sub>同一项目的标签排在一起，九种颜色里各占一种。点组名收起；右键组名换颜色、关掉整组，在 CodexHost 网页版里还能直接在这个项目里新建对话。</sub></td>
    <td valign="top"><img src="assets/icons/duck.svg" width="18" height="18" align="top">&nbsp; <b>标签栏设置</b><br><sub><kbd>+</kbd> 左边的小鸭子：开关项目分组、Agent 图标、<kbd>⌘1</kbd>–<kbd>⌘9</kbd> 和拖出新窗口，也能选语言。</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="assets/icons/clock-counter-clockwise.svg" width="18" height="18" align="top">&nbsp; <b>记住顺序</b><br><sub>重启后标签顺序、哪些小岛开着、小岛里子对话的顺序都还在。</sub></td>
    <td valign="top"><img src="assets/icons/shield-warning.svg" width="18" height="18" align="top">&nbsp; <b>不动 App 本体，手机端自动避让</b><br><sub>官方签名完好，App 照常更新；CodexHost 手机遥控端会自动禁用本插件。</sub></td>
  </tr>
</table>

<a id="子对话"></a>

### 子对话

CodexHost 里，一个对话委派出去或交接上下文时，新开的对话都算它的子对话。标签栏不让它们挤进主标签那一行：父标签上只多一个数字，再加一个点，显示这些子对话里最紧急的状态。不点这个数字，就只能看到这些。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/collapsed-zh-dark.png">
    <img alt="小岛收起时的标签栏：「重做结账流程」标签上有一个橙点、数字 5 和向下的箭头，「给 /orders 加分页」标签上是转圈和数字 1" src="assets/collapsed-zh.png" width="900">
  </picture>
</p>

点一下数字，小岛就在父标签正下方展开，有一小段线指向父标签。打开过的子对话是小岛里的标签；没打开的叠在最左边，最多露出三个头像，每个是那个子对话的 Agent 图标，外圈颜色就是它的状态，再多的显示成 +N。点这摞头像，会列出全部没打开的子对话，选一个，它就在小岛里原来的位置打开。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/island-zh-dark.png">
    <img alt="「重做结账流程」下面展开的小岛：点开了左边的头像堆，菜单标题是「还没打开（3）」，列着「审查 CSS 变量命名」（已完成，绿点）、「排查多余的重渲染」（运行中）和「起草迁移说明」；头像堆右边是已经打开的「写支付表单测试」和「核对 RTL 布局」" src="assets/island-zh.png" width="760">
  </picture>
</p>

再点一下数字，小岛就收起来。父标签离开主标签行时，小岛也会跟着走：收起父标签所在的项目组、关掉父标签，或者把它拆到新窗口。展开和收起都有动画，做到一半反悔，也会从当前位置平滑地退回去。

- <kbd>⌘1</kbd>–<kbd>⌘9</kbd> 只数主标签，展开小岛不会让它们错位。
- 关掉一个子对话标签，它会回到头像堆里；关掉父标签，整组一起关。
- 在小岛里拖动子对话可以排序，顺序会保存。拖动父标签时，小岛跟着走。
- 把子对话从小岛往上拖进主标签行，它就作为单独的标签留在第一层；右键选「移到第一层」也行。想放回去，右键选「放回父对话下」，或者直接关掉这个标签。CodexHost 侧栏里它仍然挂在父对话下面。
- 用 <kbd>↓</kbd> 和 <kbd>↑</kbd> 在父标签和小岛之间切换焦点。

Codex 桌面版不告诉标签栏哪个对话是谁的子对话，所以那里每个对话都是普通标签。

### 按项目分组

在设置里打开**按项目分组**，每个项目的标签会排在一起，用这个项目的颜色。颜色按项目来定，每次打开都一样；想换就右键组名，从九种里挑。点组名，整组收成一个小标签，显示有几个标签和最紧急的状态，项目里有对话在等你，收起来也看得见。你存下的标签顺序不会变，关掉分组，标签都回到原来的位置。

项目信息取自侧栏：Codex 桌面版看侧栏的项目列表，CodexHost 看工作区。认不出属于哪个项目的对话不进任何组，免得分错。

在 **CodexHost Web** 里，右键组名，选择「在此项目中新建对话」。草稿会在该组的新标签里打开。如果项目里已有空白草稿，CodexHost 可能会复用它。如果标签栏找不到侧栏里该工作区的新建按钮，或你清空了 CodexHost 的「新会话」快捷键，菜单就不会显示这一项。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/projects-zh-dark.png">
    <img alt="标签栏里的三个项目组：蓝色 shop-web、橙色 orders-api，绿色 docs-site 收成了组名、一个绿点和数字 1。橙色组的右键菜单里先是九个颜色（选中的是橙色），下面是「在此项目中新建对话」「收起分组」「关闭整组」" src="assets/projects-zh.png" width="900">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/settings-zh-dark.png">
    <img alt="点 + 左边的小鸭子打开的标签栏设置：按项目分组、显示 Agent 图标、⌘1–⌘9 快捷键、拖出开新窗口四个开关都开着，语言选的是跟随应用" src="assets/settings-zh.png" width="600">
  </picture>
</p>

### 在 Codex 桌面版里

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/tabs-dark.png">
  <img alt="带四种 Agent logo 的标签栏" src="assets/tabs-light.png">
</picture>

拖动一个标签，其他标签跟着让开。右键一下，就能把其余标签一次关掉。

<p align="center">
  <img alt="拖动一个标签换位置，其他标签跟着让开，再用右键菜单关掉其他标签" src="assets/drag-reorder.gif" width="820">
</p>

鼠标移到「对话选项…」上，侧栏原本的菜单就在旁边打开，标签菜单也不会消失。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/tab-menu-zh-dark.png">
  <img alt="标签的右键菜单：关闭标签、关闭其他标签、关闭右侧标签、对话选项…；旁边是 App 自己的对话菜单，有重命名、置顶、归档、永久删除等" src="assets/tab-menu-zh-light.png" width="820">
</picture>

### 在 CodexHost 里

标签栏在对话标题下面，颜色跟着 App 走。标签菜单里多了「在新窗口中打开」和「关闭所有标签」，「对话选项…」会在旁边打开 CodexHost 自己的会话菜单：置顶、移动到分区、重命名、分叉、复制链接、归档、删除。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/menu-zh-dark.png">
    <img alt="「设置页深色模式」标签的右键菜单：关闭标签、关闭其他标签、关闭右侧标签、关闭所有标签、在新窗口中打开、对话选项…；旁边开着 CodexHost 的会话菜单：置顶、重命名、移到分区、分叉、复制链接、归档、删除" src="assets/menu-zh.png" width="780">
  </picture>
</p>

群聊也有自己的标签，带实时状态和「群聊选项…」。标签对应的对话被归档或删除了，点开会看到一页说明；归档的对话点一下就能恢复。

在 CodexHost 手机遥控端（手机浏览器、PWA、Android 客户端，以及窄于 640 px 的手机布局），插件会自己关掉，把切换对话交给 CodexHost 自带的手机界面。拆出来的独立窗口里，「放回主窗口」按钮放在对话标题栏里，不挡标题栏的按钮，也不挡右侧栏。

<a id="安装"></a>

## <img src="assets/icons/download-simple.svg" width="22" height="22" align="top"> 安装

<table>
  <tr>
    <th width="33%"><img src="assets/icons/plug.svg" width="22" height="22"><br>我用 CodexHost</th>
    <th width="33%"><img src="assets/icons/package.svg" width="22" height="22"><br>我要 zip 包</th>
    <th width="33%"><img src="assets/icons/lightning.svg" width="22" height="22"><br>我不用 CodexHost</th>
  </tr>
  <tr>
    <td valign="top"><sub>在 CodexHost 插件市场装 <b>鸭塘标签</b>（英文界面搜 <b>TabPond</b>）。CodexHost 桌面版、网页版和 Codex 桌面版都能用。</sub><br><br><a href="#装成-codexhost-插件">插件市场 ↓</a></td>
    <td valign="top"><sub>下载 <a href="https://github.com/yuanruoyu515/tabpond/releases/latest/download/chatgpt-codex-tabs.zip"><code>chatgpt-codex-tabs.zip</code></a>，在 CodexHost 里导入。</sub><br><br><a href="#装成-codexhost-插件">导入 zip ↓</a></td>
    <td valign="top"><sub>用一个后台脚本，单独给 Codex 桌面版加上标签栏。</sub><br><br><a href="#不用-codexhost独立安装">独立安装 ↓</a></td>
  </tr>
</table>

> [!TIP]
> **让 AI Agent 帮你装。**[AGENTS.md](AGENTS.md) 是写给编程 Agent 看的：前提条件、具体命令、怎么验证、哪些东西不能碰。把下面这段贴给 Claude Code、Codex 或任何能跑命令的 Agent：
>
> ```text
> Set up https://github.com/yuanruoyu515/tabpond on this Mac. Follow AGENTS.md in that repo and stop to ask me before restarting my desktop app.
> ```

### 开始之前

| 需要 | 说明 |
|---|---|
| 一台 Mac | 在 macOS 27.0.1 上测过 |
| `/Applications` 里的 `ChatGPT.app`（带 Codex 的 Electron 版） | 测过 26.1027.51404 和 26.1029.61003。`Codex.app` 也能识别，但没测过 |
| [CodexHost](https://github.com/BytePioneer-AI/codex-host)，插件要用 | 测过 0.17 及以上版本。独立安装用不着 |
| `/usr/bin/python3`，独立安装要用 | 在终端运行 `python3 --version`。如果 macOS 提示安装开发者工具，点「安装」 |

<a id="装成-codexhost-插件"></a>

### <img src="assets/icons/number-circle-one.svg" width="20" height="20" align="top"> 装成 CodexHost 插件

1. **从插件市场装：**打开插件中心（CodexHost 桌面版和网页版是左侧的「插件」，Codex 桌面版是「设置 → 插件」），搜 **鸭塘标签**（或 **TabPond**），安装。
2. **或者用 Release 里的包：**下载 [`chatgpt-codex-tabs.zip`](https://github.com/yuanruoyu515/tabpond/releases/latest/download/chatgpt-codex-tabs.zip)，在插件中心点「导入插件」，选这个 zip。

装好就能用。在插件中心关掉它，标签栏马上消失。在 Codex 桌面版里，App 要由 CodexHost 启动才会有标签栏；想从 Dock 直接打开也有，再装 [codexhost-auto-launch](#从-dock-打开-codex-app)。

<a id="local-build"></a>

<details>
<summary><b>在 CodexHost 桌面版里拆出窗口</b></summary>
<br>

在浏览器里，拆出来的标签会开成弹出窗口（如果被浏览器拦截，标签会留在栏里并弹出提示）。新版基于 Electron 的 CodexHost 桌面版（macOS 和 Windows）直接用自带的独立会话窗口打开，共用登录态、主题和缩放。旧版非 Electron 的 CodexHost 桌面版会回退到插件自带的小后端：macOS 上用辅助进程画原生窗口，拆出第一个标签时启动、关掉最后一个时退出；Windows 上用 Microsoft Edge 的应用窗口打开（没装 Edge 就用 Chrome），用插件数据目录里的单独配置，不碰你自己的浏览器资料。

</details>

<a id="不用-codexhost独立安装"></a>

### <img src="assets/icons/number-circle-two.svg" width="20" height="20" align="top"> 不用 CodexHost（独立安装）

下载 [`chatgpt-codex-tabs-standalone.tar.gz`](https://github.com/yuanruoyu515/tabpond/releases/latest/download/chatgpt-codex-tabs-standalone.tar.gz) 并双击解压，或者 clone 仓库。然后在终端里运行：

```bash
cd ~/Downloads/chatgpt-codex-tabs     # 如果你是 git clone 下来的，改成 cd tabpond
python3 install.py --standalone
python3 doctor.py
```

如果 App 正开着，先退出，再像平常一样从 Dock 打开。窗口出现后会关掉一次，几秒后带着标签栏重新出现。这种装法标签上只有标题，Agent logo 要 CodexHost 才有。

> [!TIP]
> **没用过终端？**按 <kbd>⌘</kbd><kbd>空格</kbd>，输入 `终端` 或 `Terminal`，回车。每行命令粘贴进去按回车。

`doctor.py` 每一行都应该是 `[ok]`。标着 `[!!]` 的那行会告诉你缺什么，见[排查](#排查)。检查通过后，下载的文件夹可以删掉：需要的文件都复制到了 `~/Library/Application Support/chatgpt-tabs-inject/`，开机自动运行。

<details>
<summary><b>同一个脚本，配合 CodexHost 用（不装插件）</b></summary>
<br>

`python3 install.py`（不带 `--standalone`）装的后台脚本是配合 CodexHost 用的：CodexHost 负责打开 App 的调试端口，脚本只管注入标签栏。按 CodexHost 的 README 通过它启动 App。插件能做同样的事，还不用后台脚本，所以大多数人直接装插件就好。重新运行 `install.py`，带不带 `--standalone` 决定切到哪一种。插件也开着的话，脚本会自己让开。

</details>

<details>
<summary><b>独立安装会重启什么、不会重启什么</b></summary>
<br>

App 打开时没有调试端口，注入器会把刚启动的这个进程退掉，带上端口重新打开。哪些启动它会动，是有分寸的：

- 只重开启动不到 20 秒的 App。已经开了更久的，就算没有端口也不碰。
- 有 CodexHost 启动器在跑时，注入器把启动交给 CodexHost，自己只负责注入。
- 重开后还是没有端口，就暂停 10 分钟不再重开，避免来回循环。

</details>

<a id="从-dock-打开-codex-app"></a>

<details>
<summary><b>配合 CodexHost 时，从 Dock 打开 Codex App</b></summary>
<br>

原版 CodexHost 只在你通过它启动 App 时接管。直接从 Dock、访达或聚焦搜索打开 ChatGPT/Codex，标签栏就没地方加载。

我写的配套工具 [codexhost-auto-launch](https://github.com/yuanruoyu515/codexhost-auto-launch) 解决这个问题：它发现冷启动后交给 CodexHost 接管，标签栏也就跟着出来了。需要 macOS 13 以上，以及 Xcode 命令行工具里的 Swift 6：

```bash
git clone https://github.com/yuanruoyu515/codexhost-auto-launch.git
cd codexhost-auto-launch
python3 install.py
```

如果装过 [codex-host#702](https://github.com/BytePioneer-AI/codex-host/pull/702) 里的旧版辅助程序，安装脚本会帮你迁移。不要和独立安装一起用，独立安装自己就能处理冷启动。每次冷启动 App 会重启一次（窗口闪一下），那是 CodexHost 在接管。

</details>

<a id="排查"></a>

## <img src="assets/icons/stethoscope.svg" width="22" height="22" align="top"> 排查

**插件：**CodexHost 里没有标签栏？先看插件中心里 **鸭塘标签**（**TabPond**）有没有打开。在 Codex 桌面版里，App 必须是由 CodexHost 启动的。

**独立脚本：**运行 `python3 doctor.py`，看第一行 `[!!]`。

| `[!!]` 那一行 | 意思 | 怎么办 |
|---|---|---|
| `Desktop app` | `/Applications` 里没有 ChatGPT.app / Codex.app | 先装 Codex 桌面版 |
| `CodexHost` | 选了配合 CodexHost 的装法，但没装 CodexHost | 装上 CodexHost，或者切换：`python3 install.py --standalone` |
| `Injector LaunchAgent` | 后台脚本没在运行 | 再运行一次 `python3 install.py`（独立安装记得加 `--standalone`） |
| `App started with a debug port` | App 没开，或者打开时没带端口 | CodexHost：退出后通过 CodexHost 启动，或者装 [codexhost-auto-launch](https://github.com/yuanruoyu515/codexhost-auto-launch)。独立安装：退出再重新打开 |
| `Tab bar injected` | 端口有了，标签栏还没出来 | 等 5 秒再运行一次 `doctor.py`。还不行的话，可能是 App 改版了；带上 `doctor.py` 打出来的 `inject.log` 那几行[提个 issue](https://github.com/yuanruoyu515/tabpond/issues) |

## <img src="assets/icons/trash.svg" width="22" height="22" align="top"> 卸载

**插件：**在 CodexHost 插件中心里移除 **鸭塘标签**（**TabPond**）。

**独立脚本：**

```bash
python3 uninstall.py
rm -rf ~/Library/Application\ Support/chatgpt-tabs-inject
```

已经显示在屏幕上的标签栏，下次页面刷新或 App 重启后消失。

## <img src="assets/icons/warning-circle.svg" width="22" height="22" align="top"> 限制

- 在 Codex 桌面版里，只有本地的 Codex 对话有标签。远程主机、云端任务和普通 ChatGPT 聊天暂时没有。
- 「对话选项…」需要侧栏里有这个对话的那一行。对话在折叠的项目里，或者已经不在 CodexHost 的「最近」列表里时，这一项是灰的。
- 群聊只能留在主窗口，不能拆成独立窗口。
- CodexHost 手机遥控端（手机浏览器、PWA、Android 客户端及 `< 640 px` 手机布局）默认禁用本插件，直接使用官方移动端切换界面。
- CodexHost 原生 Subagent 只在右侧栏的查看器里显示，不在侧栏树和 `watchTree` 里，所以不会出现在小岛中。
- 子对话小岛需要 CodexHost。Codex 桌面版不提供父对话的信息。
- 没有 CodexHost 就没有 Agent logo，标签上只有标题。
- 独立安装模式下，每次冷启动 App 会多启动一次，多花几秒。
- 标签栏依赖 App 页面上的 DOM 属性。App 更新后这些属性改了名，标签栏就不出来，直到选择器跟着改。

> [!WARNING]
> 独立脚本和 CodexHost 都会在 `127.0.0.1` 上打开 Codex App 的调试端口。只有这台 Mac 能连上，但这台 Mac 上运行的任何程序都能连进去，在 App 里执行代码。

## <img src="assets/icons/tree-structure.svg" width="22" height="22" align="top"> 原理

<details>
<summary><b>技术细节</b></summary>
<br>

1. **一份渲染代码，三个宿主。**`src/renderer.js` 是一个函数。独立注入器用 `{css}` 调它；CodexHost 插件在 Codex 桌面版里用 `{ext}`，在 CodexHost 自己的界面里用 `{web}`。
2. **Codex 桌面版。**App 带着绑定在 `127.0.0.1` 的 `--remote-debugging-port` 运行：CodexHost 启动时会加这个参数；独立模式下，`inject.py` 发现刚启动、没带端口的进程，就退掉它再带上端口重开。`src/inject.py`（一个 LaunchAgent）找到主窗口（`app://-/index.html`），用 DevTools 协议送进 `renderer.js` 和 `tabs.css`，按内容哈希判断要不要重新注入。装成 CodexHost 插件时，同一份文件改走 CodexHost 的桌面扩展接口。
3. **读 Codex 的界面。**标签来自侧栏每一行的 `data-app-action-sidebar-thread-*`。有 CodexHost 时，Agent logo 从它的 `data-codexhost-sidebar-agent-icon` 复制，按 Agent 缓存。切换时点侧栏那一行，找不到就发 App 自己的 `open-in-main-window` 消息。「对话选项…」把右键转给侧栏那一行，由 App 弹出原生菜单。之所以悬停打开，是因为刚点过鼠标就弹出的原生菜单，macOS 会放在光标底下。
4. **CodexHost 自己的界面。**`codexhost/web.mjs` 把渲染代码包成插件的 `web` 入口。当前对话来自 `api.session`；标题、Agent 和运行状态从侧栏行的 data 属性只读取得，或者查 `api.threads.watchTree`。标签栏用 `api.dom.mount` 挂进对话那一栏。
5. **拆出窗口。**拆出来的窗口打开 `?session=<id>&cxTabsWindow=1`，插件在那里隐藏侧栏，让对话栏铺满窗口。浏览器里用 `window.open` 打开。新版 Electron 壳的 CodexHost 桌面版（macOS 和 Windows）直接调桌面壳提供的 `window.__codexhostWindows.openSession` 开原生会话窗口。旧版桌面壳回退到插件后端（`codexhost/backend/`）：macOS 上用系统自带的 `osascript` 跑 `window-helper.js` 画 WebKit 窗口，走 stdin 传 `web-service-ready.json` 里的本机登录链接；Windows 上用 `--app=<url>` 启动 Edge 或 Chrome，配单独配置目录和 `127.0.0.1` 上的 DevTools 端口，走 HTTP 接口聚焦和关闭窗口。Codex 桌面版里，标签栏直接发 App 自己的 `open-in-new-window` 消息。
6. **放回主窗口。**「放回主窗口」把这个对话写进插件的共享设置（`api.storage`），所有 CodexHost 页面都收得到，跨进程也一样。主窗口收到后加回标签并打开它。浏览器弹窗直接调 `window.close()` 关掉自己；Electron 会话窗口先请后端调 `ctx.windows.showHost` 把本机主窗口带到前面，再 `window.close()` 关掉自己；旧版桌面壳由后端关窗口并把 CodexHost 带到前面。
7. **干净退出。**插件改 App 自己的元素时只用 CodexHost 的 data 属性标记；关掉插件时，CodexHost 会把标签栏、样式和标记一起收走。

我一开始走的是改包的路：复制一份 App，改 `app.asar`，再 ad-hoc 重签名。macOS 直接拒绝启动（先是受限 entitlement 导致 spawn error 163，后来 Team ID 不一致，库校验又过不去），而且每次官方更新都得从头再来。运行时注入没有这些麻烦。

| 路径 | 是什么 |
|---|---|
| `src/renderer.js` | 标签栏本体 |
| `src/tabs.css` / `src/tabs-web.css` | 样式；后一个只给 CodexHost 自己的界面用 |
| `src/inject.py` | 独立注入器，一个只用标准库的最小 DevTools 客户端 |
| `codexhost/` | CodexHost 插件：清单、入口包装、图标，以及窗口后端 |
| `build_extension.py` | 把插件 zip 和独立安装包打到 `dist/` |
| `install.py` / `uninstall.py` / `doctor.py` | 注册、移除和检查 LaunchAgent |
| `AGENTS.md` | 给 AI Agent 的配置说明 |

</details>

## 致谢

- 标签样式参考了 [Horizontal Tabs](https://github.com/b-nnett/codexplusplus-horizontal-tabs)，这里的代码是另外实现的。
- Agent logo 都是运行时从 [CodexHost](https://github.com/BytePioneer-AI/codex-host) 读来的。「works with CodexHost」徽章里的水獭是 CodexHost 的 logo，用来指向那个项目；本仓库和它没有隶属关系。
- 小节图标：[Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons)（MIT）。

<p align="center"><sub>Ruoyu 做的 · <a href="https://www.threads.com/@realtimyry">Threads 上的 @realtimyry</a> · <a href="LICENSE">MIT 许可</a></sub></p>
