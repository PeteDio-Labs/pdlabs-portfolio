// The 3D viewer's engine for /adventure. The page loads this file only when a reader opens the adventure, so the home page and
// the case studies do not pay for three.js. It only registers the engine: the app has already started the viewers on the page, and a viewer loads the engine when a reader presses Explore.
import { registerViewer3d } from 'toonish-ui';

// three.js is a separate chunk that loads when a reader presses Explore, not when the page opens.
registerViewer3d(() => import('toonish-ui/viewer3d-three').then((m) => m.threeEngine));

/** Starts the walkable world on this page. It opens full screen on arrival when the browser can draw 3D, and "Read as text" closes it. */
export function startRoom(root: ParentNode) {
  const host = root.querySelector<HTMLElement>('[data-room]'); const opener = root.querySelector<HTMLButtonElement>('[data-room-open]');
  if (!host || !opener || opener.dataset.bound) return; opener.dataset.bound = '1';
  const picks = [...root.querySelectorAll<HTMLButtonElement>('[data-room-pick]')];
  const studies: Record<string, { href: string; title: string }> = {};
  for (const b of picks) if (b.dataset.studyHref) studies[b.dataset.roomPick!] = { href: b.dataset.studyHref, title: b.dataset.studyTitle ?? 'Read more' };
  let busy = false; let open = false;
  const close = () => { open = false; host.hidden = true; host.remove(); document.body.style.overflow = ''; opener.focus(); };
  const enter = async (id: string) => {
    if (busy || open) return; busy = true; open = true;
    document.body.append(host); host.hidden = false; document.body.style.overflow = 'hidden';
    const note = document.createElement('p'); note.textContent = 'Loading the lab...'; note.style.cssText = 'margin:0;padding:24px;color:#f4f6ff;font:700 18px system-ui'; host.replaceChildren(note);
    try { const m = await import('./adventure-room.ts'); await m.mountRoom(host, id, { studies, onClose: close }); note.remove(); host.focus(); }
    catch { open = false; host.hidden = true; host.remove(); document.body.style.overflow = ''; }
    busy = false;
  };
  opener.addEventListener('click', () => { void enter('lobby'); });
  for (const b of picks) b.addEventListener('click', () => { void enter(b.dataset.roomPick!); });
  const gl = document.createElement('canvas').getContext('webgl2');
  if (gl && !matchMedia('(prefers-reduced-data: reduce)').matches) void enter('lobby');
}
