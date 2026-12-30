# Marketing images

Sources for the README images and the CodexHost market screenshots in `assets/`. The tab bar in every image is the real `src/renderer.js` with `src/tabs.css` and `src/tabs-web.css`, running in `web` mode inside `mock.html`, a stand-in for CodexHost's Web UI with a stub extension API. The host around it (sidebar, conversation, CodexHost's thread menu) is a mock-up with made-up threads. Color tokens are CodexHost's own; harness logos are read from the installed CodexHost app at render time and are not stored here.

Fonts: Century Gothic from Microsoft Office's bundle, PingFang SC from macOS.

```bash
npm i puppeteer-core@23 --prefix /tmp/pp            # once, anywhere outside the repo
node design/marketing/server.mjs &                   # http://127.0.0.1:4917, serves the repo, /chapp/ and /fonts/
export PUPPETEER_DIR=/tmp/pp
node design/marketing/shoot.mjs                      # raw 2x shots into design/marketing/shots/ (not committed)
node design/marketing/compose.mjs                    # framed crops, banners and store-N.png into assets/
```

`mock.html?scene=hero|collapsed|projects|menu|settings&lang=en|zh&theme=light|dark` opens a scene by hand. Shots use reduced motion so nothing is caught mid-animation.

Store screenshots (`store-1.png` … `store-4.png`) must stay PNG and under 512 KiB each; `build_extension.py` checks both.
