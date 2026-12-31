#!/usr/bin/env python3
"""Builds index.html: the settings panel (CSS and icons taken from src/) with three author-pill proposals."""
import pathlib, re
here = pathlib.Path(__file__).parent; root = here.parent.parent
css = (root/'src/tabs.css').read_text(); web = (root/'src/tabs-web.css').read_text(); js = (root/'src/renderer.js').read_text()
mock = (root/'design/marketing/mock.css').read_text()
P = '#ruoyu-chat-tabs-prefs'
panel = '\n'.join(l for l in css.splitlines() if P in l and not l.startswith('@media'))
panel += '\n' + '\n'.join(l for l in web.splitlines() if P in l and not l.startswith(('@media', '[data-cx')))
panel = panel.replace(P, '.prefs')
light = re.search(r'^body\{(--dsw.*?)--side', mock, re.S | re.M).group(1)
dark = re.search(r'^body\[data-ds-dark-theme\]\{(--dsw.*?)--side', mock, re.S | re.M).group(1)
duck = re.search(r"duck: '(<svg.*?</svg>)'", js).group(1); chev = re.search(r"chevron: '(<svg.*?</svg>)'", js).group(1)
# Official marks, path data from simple-icons.
LOGO = {
 'github': 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
 'threads': 'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z'}
def pill(kind, state=''):
    name, href = (('yuanruoyu515', 'https://github.com/yuanruoyu515') if kind == 'github' else ('路過的鹹酥雞', 'https://www.threads.com/@emotionalsupportoaster'))
    link = f'href="{href}" target="_blank" rel="noopener noreferrer"'
    lang = ' lang="zh-Hant"' if kind == 'threads' else ''
    return (f'<a class="pill {state}" {link}><svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><path d="{LOGO[kind]}"/></svg>'
            f'<span class="name"{lang}>{name}</span><svg class="out" width="9" height="9" viewBox="0 0 9 9" aria-hidden="true"><path d="M2 7 7 2M3 2h4v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></a>')
both = pill('github') + pill('threads')
def switch(t, on): return f'<label class="rt-prefs-row"><span class="rt-prefs-label">{t}</span><input type="checkbox" role="switch" class="rt-switch"{" checked" if on else ""}></label>'
def author(v):
    if v == 'a': return f'<div class="pills">{both}</div>'
    if v == 'b': return f'<div class="cap">作者</div><div class="pills">{both}</div>'
    return f'<div class="rt-prefs-group"><div class="rt-prefs-row author"><span class="rt-prefs-label">作者</span><div class="pills">{both}</div></div></div>'
def prefs(v, tone): return f'''<div class="prefs rt-prefs-open v-{v}" data-tone="{tone}"><div class="rt-prefs-head"><span class="rt-prefs-icon">{duck}</span><span class="rt-prefs-title">标签栏设置</span></div>
<div class="rt-prefs-group">{switch('按项目分组', 1)}{switch('显示 Agent 图标', 1)}</div><div class="rt-prefs-group">{switch('⌘1–⌘9 快捷键', 1)}{switch('拖出开新窗口', 1)}</div>
<div class="rt-prefs-group"><label class="rt-prefs-row"><span class="rt-prefs-label">语言</span><span class="rt-select-wrap"><select class="rt-select" aria-label="语言"><option>跟随应用</option></select>{chev}</span></label></div>{author(v)}</div>'''
INFO = {'a': ('A', '居中签名', '两颗等宽胶囊居中，放在面板最底下，不加标题。'),
        'b': ('B', '整宽按钮', '和设置卡片同宽，上方有“作者”小标题，右端有外链箭头。'),
        'c': ('C', '设置行', '左边写“作者”，右边叠两颗小胶囊，跟“语言”那行对齐。')}
heads = ''.join(f'<header><h2><b>{k}</b>{t}</h2><p>{d}</p></header>' for k, t, d in INFO.values())
STATES = [('', '默认'), ('is-hover', '悬停'), ('is-press', '按下'), ('is-focus', '键盘焦点')]
def states(tone):
    rows = ''.join(f'<div class="st-row"><span class="st-k">{INFO[v][0]}</span>' + ''.join(f'<div class="prefs st v-{v}" data-tone="{tone}"><div class="pills">{pill("github", s)}</div></div>' for s, _ in STATES) + '</div>' for v in 'abc')
    return f'<section class="band {tone}"><div class="st-row st-head"><span class="st-k"></span>' + ''.join(f'<span>{t}</span>' for _, t in STATES) + f'</div>{rows}</section>'
html = f'''<!doctype html>
<!-- Generated by build.py. Design draft only; nothing here ships. -->
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>作者链接胶囊</title>
<style>
@font-face{{font-family:CG;src:local("Century Gothic"),url("file:///Applications/Microsoft%20Excel.app/Contents/Resources/DFonts/Century%20Gothic.ttf")}}
@font-face{{font-family:CG;font-weight:700;src:local("Century Gothic Bold"),url("file:///Applications/Microsoft%20Excel.app/Contents/Resources/DFonts/Century%20Gothic%20Bold.ttf")}}
*{{box-sizing:border-box}}
body{{margin:0;background:#fff;color:#1a1c1f;font:400 14px/1.6 CG,"PingFang SC",sans-serif;-webkit-font-smoothing:antialiased}}
.wrap{{max-width:1080px;margin:0 auto;padding:40px 24px 56px}}
h1{{font-size:26px;line-height:1.25;letter-spacing:-.02em;margin:0 0 6px}} .lead{{margin:0 0 32px;color:#5c6066}}
h2{{font-size:16px;margin:0 0 4px}} h2 b{{margin-right:8px}} h3{{font-size:16px;margin:40px 0 12px}} header p{{margin:0;color:#5c6066;font-size:13px}}
.cols{{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}} .heads{{padding:0 24px;margin-bottom:16px}}
.band{{border-radius:20px;padding:32px 24px;margin-bottom:16px;color:var(--dsw-alias-label-primary)}} .panels{{justify-items:center;align-items:start}}
.light{{color-scheme:light;background:#eeeef1;{light}}} .dark{{color-scheme:dark;background:rgb(24,24,24);{dark}--dsw-font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}}
{panel}
.prefs{{position:relative!important;z-index:0!important}}
/* ---- proposal: the pill ---- */
.prefs .pills{{display:grid;gap:6px}}
.prefs .pill{{--edge:light-dark(transparent,rgb(255 255 255/.26));display:flex;align-items:center;gap:7px;border-radius:999px;background:#000;color:#fff;box-shadow:inset 0 0 0 1px var(--edge);text-decoration:none;white-space:nowrap;cursor:default;font-weight:550;outline:0 solid transparent;transition:background-color var(--rt-t-fast) var(--rt-ease),box-shadow var(--rt-t-fast) var(--rt-ease),transform var(--rt-t-press) ease-out}}
.prefs .name:lang(zh-Hant){{font-family:"PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif;font-weight:500}}
.prefs .pill .logo{{flex:none;width:15px;height:15px;fill:currentColor}} .prefs .pill .out{{display:none;color:rgb(255 255 255/.6)}}
.prefs .pill:is(:hover,.is-hover){{--edge:light-dark(transparent,rgb(255 255 255/.4));background:light-dark(#2c2c2e,#1f1f21)}}
.prefs .pill:is(:active,.is-press){{--edge:light-dark(transparent,rgb(255 255 255/.4));background:light-dark(#3a3a3c,#2f2f31);transform:scale(.97)}}
.prefs .pill:is(:focus-visible,.is-focus){{outline:2px solid var(--rt-ring);outline-offset:2px}}
/* A: hugs its content, both as wide as the longer one */
.v-a .pills{{width:max-content;margin:14px auto 6px}} .v-a .pill{{height:30px;padding:0 14px 0 11px;font-size:12.5px}}
/* B: as wide as the cards */
.v-b .cap{{margin:12px 4px 6px;font-size:11.5px;line-height:16px;font-weight:500;color:var(--rt-muted)}}
.v-b .pill{{height:34px;padding:0 13px 0 12px;font-size:13px}} .v-b .pill .name{{flex:1}} .v-b .pill .out{{display:block}}
/* C: a settings row */
.v-c .author{{align-items:flex-start;padding-block:8px}} .v-c .author:hover{{background:none}} .v-c .author .rt-prefs-label{{line-height:26px}}
.v-c .pills{{gap:5px}} .v-c .pill{{height:26px;padding:0 11px 0 8px;gap:6px;font-size:12px}} .v-c .pill .logo{{width:13px;height:13px}}
@media(prefers-reduced-motion:reduce){{.prefs .pill{{transition:none;transform:none!important}}}}
@media(prefers-contrast:more){{.prefs .pill{{--edge:light-dark(transparent,#fff)!important}}}}
@media(forced-colors:active){{.prefs .pill{{border:1px solid LinkText}}}}
/* state sheet */
.st-row{{display:grid;grid-template-columns:24px repeat(4,1fr);gap:16px;align-items:center;justify-items:center}} .st-row+.st-row{{margin-top:12px}}
.st-head{{font-size:12px;color:var(--dsw-alias-label-secondary)}} .st-k{{font-weight:700}}
.prefs.st{{width:100%;max-width:212px;padding:12px;opacity:1;transform:none;height:60px;display:grid;align-content:center}} .prefs.st .pills{{margin:0}} .prefs.st:not(.v-b) .pills{{margin:0 auto;width:max-content}}
@media(max-width:920px){{.panels,.heads{{grid-template-columns:1fr}}.states{{overflow-x:auto}}.states .band{{min-width:880px}}}}
</style>
<div class="wrap"><h1>作者链接胶囊</h1><p class="lead">三种放法，黑底白标白字都一样。面板里的胶囊可以悬停、按下，也能用 Tab 走到。最后选了 A。</p>
<div class="cols heads">{heads}</div>
<section class="band light cols panels">{''.join(prefs(v, 'light') for v in 'abc')}</section>
<section class="band dark cols panels">{''.join(prefs(v, 'dark') for v in 'abc')}</section>
<h3>四种状态</h3><div class="states">{states('light')}{states('dark')}</div></div></html>'''
(here/'index.html').write_text(html)
