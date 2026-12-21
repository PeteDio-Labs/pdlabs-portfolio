// The 3D viewer's engine for /adventure. The page loads this file only when a reader opens the adventure, so the home page and
// the case studies do not pay for three.js. It only registers the engine: the app has already started the viewers on the page, and a viewer loads the engine when a reader presses Explore.
import { registerViewer3d } from 'toonish-ui';

// three.js is a separate chunk that loads when a reader presses Explore, not when the page opens.
registerViewer3d(() => import('toonish-ui/viewer3d-three').then((m) => m.threeEngine));

/** Starts the 3D server on this page. It opens full screen on arrival when the browser can draw 3D, and "Read as text" closes it. */
export function startRoom(root: ParentNode) {
  const host = root.querySelector<HTMLElement>('[data-room]'); const opener = root.querySelector<HTMLButtonElement>('[data-room-open]');
  if (!host || !opener || opener.dataset.bound) return; opener.dataset.bound = '1';
  const studies: Record<string, { href: string; title: string }> = {};
  for (const a of root.querySelectorAll<HTMLElement>('[data-flow-study]')) studies[a.dataset.flowStudy!] = { href: a.dataset.href!, title: a.dataset.title! };
  let busy = false; let open = false; let cancelled = false; let handle: { dispose: () => void } | null = null;
  const inertOthers = (on: boolean) => { for (const el of document.body.children) if (el !== host) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } };
  const close = () => { open = false; cancelled = true; handle = null; host.hidden = true; host.remove(); inertOthers(false); document.body.style.overflow = ''; opener.focus(); };
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && open && busy) { handle?.dispose(); close(); } };
  document.addEventListener('keydown', esc);
  const enter = async (chapter?: string) => {
    if (busy || open) return; busy = true; open = true;
    cancelled = false; document.body.append(host); inertOthers(true); host.hidden = false; document.body.style.overflow = 'hidden';
    const note = document.createElement('p'); note.textContent = 'Loading the lab...'; note.style.cssText = 'margin:0;padding:24px;color:#f4f6ff;font:700 18px system-ui'; host.replaceChildren(note); host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'Loading the 3D lab. Press Escape to cancel.'); host.tabIndex = -1; host.focus();
    try {
      const m = await import('./adventure-server.ts'); const h = await m.mountServer(host, { studies, onClose: close });
      if (cancelled) { h.dispose(); } else { handle = h; note.remove(); if (chapter) h.playStop(chapter); (host.querySelector('select') as HTMLElement | null)?.focus({ preventScroll: true }); }
    } catch { open = false; host.hidden = true; host.remove(); inertOthers(false); document.body.style.overflow = ''; }
    busy = false;
  };
  opener.addEventListener('click', () => { void enter(); });
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-flow-go]')) b.addEventListener('click', () => { void enter(b.dataset.flowGo); });
  // A reader who comes for the page gets it (?text); everyone else lands in the server. Read as text and Escape close it.
  if (document.createElement('canvas').getContext('webgl2') && !new URLSearchParams(location.search).has('text')) void enter();
}
