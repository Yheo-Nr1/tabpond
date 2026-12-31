// Minimal backend of the Codex Tabs extension (spawns no external processes).
//
// CodexHost's Electron desktop shell opens popped-out tabs natively in the page via
// window.__codexhostWindows.openSession, and session windows close themselves with window.close().
// The page has no API to raise or unhide the main window, so "Move back to main window" calls
// windows/return here to invoke ctx.windows.showHost('/?session=<id>') on local home origins.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const THREAD = /^[\w.:-]{1,256}$/;

export function activate(ctx) {
  // ctx.dataDir is $CODEXHOST_DATA_DIR/host-extension-data/<id>.
  const ready = path.resolve(ctx.dataDir, '..', '..', 'web-service-ready.json');

  async function homeOrigin() {
    const { loginUrl } = JSON.parse(await readFile(ready, 'utf8'));
    const url = new URL(loginUrl);
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1') throw new Error('Unexpected Web UI address');
    return url.origin;
  }

  // Raise the local main window via an in-page session route (no reload), then the caller closes
  // itself with window.close(). Remote Host-Switched sessions skip showHost so the main window is
  // not bounced back to the home host.
  ctx.handle('windows/return', async (params) => {
    const threadId = params?.threadId;
    if (typeof threadId !== 'string' || !THREAD.test(threadId)) return { ok: false };
    if (typeof ctx.windows?.showHost === 'function' && typeof params?.origin === 'string') {
      const origin = await homeOrigin().catch(() => null);
      if (origin && params.origin === origin) {
        await ctx.windows.showHost('/?session=' + encodeURIComponent(threadId)).catch(() => null);
      }
    }
    return { ok: true };
  });
}
