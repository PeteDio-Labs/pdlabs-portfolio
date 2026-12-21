// The 3D viewer's engine for /adventure. The page loads this file only when a reader opens the adventure, so the home page and
// the case studies do not pay for three.js. It only registers the engine: the app has already started the viewers on the page, and a viewer loads the engine when a reader presses Explore.
import { registerViewer3d } from 'toonish-ui';

// three.js is a separate chunk that loads when a reader presses Explore, not when the page opens.
registerViewer3d(() => import('toonish-ui/viewer3d-three').then((m) => m.threeEngine));

/** Starts the walkable room on this page: a button loads three.js and the models, then mounts the scene. */
export function startRoom(root: ParentNode) {
  const host = root.querySelector<HTMLElement>('[data-room]'); const go = root.querySelector<HTMLButtonElement>('[data-room-go]');
  if (!host || !go || go.dataset.bound) return; go.dataset.bound = '1';
  go.addEventListener('click', async () => {
    go.disabled = true; go.setAttribute('aria-live', 'polite'); go.textContent = 'Loading the room...';
    try { const m = await import('./adventure-room.ts'); host.hidden = false; await m.mountRoom(host); go.hidden = true; host.focus(); }
    catch { host.hidden = true; go.disabled = false; go.textContent = 'The room did not load. Try again'; }
  });
}
