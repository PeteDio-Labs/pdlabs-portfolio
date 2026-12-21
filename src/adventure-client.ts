// The 3D viewer's engine for /adventure. The page loads this file only when a reader opens the adventure, so the home page and
// the case studies do not pay for three.js. It only registers the engine: the app has already started the viewers on the page, and a viewer loads the engine when a reader presses Explore.
import { registerViewer3d } from 'toonish-ui';

// three.js is a separate chunk that loads when a reader presses Explore, not when the page opens.
registerViewer3d(() => import('toonish-ui/viewer3d-three').then((m) => m.threeEngine));

/** Starts the walkable rooms on this page: the first room button loads three.js and the models, later buttons swap the room. */
export function startRoom(root: ParentNode) {
  const host = root.querySelector<HTMLElement>('[data-room]'); const picks = [...root.querySelectorAll<HTMLButtonElement>('[data-room-pick]')];
  if (!host || !picks.length || picks[0].dataset.bound) return; picks[0].dataset.bound = '1';
  type Mounted = { setRoom: (id: string) => Promise<void> };
  let mounted: Mounted | null = null; let loading = false;
  const mark = (id: string) => picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.roomPick === id)));
  for (const b of picks) b.addEventListener('click', async () => {
    const id = b.dataset.roomPick!; if (loading) return;
    if (mounted) { await mounted.setRoom(id); mark(id); return; }
    loading = true; const label = b.textContent; b.setAttribute('aria-live', 'polite'); b.textContent = 'Loading...';
    try { const m = await import('./adventure-room.ts'); host.hidden = false; mounted = await m.mountRoom(host, id); mark(id); host.focus(); }
    catch { host.hidden = true; mounted = null; }
    b.textContent = label; loading = false;
  });
}
