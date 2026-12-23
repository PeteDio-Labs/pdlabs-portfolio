// Starts the brain tour on /adventure. The page loads this file only there, and three.js only when the tour opens, so the
// home page and the case studies do not pay for it.

/** It opens full screen on arrival when the browser can draw 3D, and "Read as text" closes it. */
export function startRoom(root: ParentNode) {
  const host = root.querySelector<HTMLElement>('[data-room]'); const opener = root.querySelector<HTMLButtonElement>('[data-room-open]');
  if (!host || !opener || opener.dataset.bound) return; opener.dataset.bound = '1';
  const buttons = [opener, ...root.querySelectorAll<HTMLButtonElement>('[data-part-go]')];
  // With no 3D the buttons would do nothing, so they go and the words stay.
  const unavailable = () => { const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = 'The 3D tour could not start in this browser. The same seven parts are below as text.'; opener.parentElement!.after(p); for (const b of buttons) b.hidden = true; };
  if (!document.createElement('canvas').getContext('webgl2')) { unavailable(); return; }
  const studies: Record<string, { href: string; title: string }> = {};
  for (const a of root.querySelectorAll<HTMLElement>('[data-part-study]')) studies[a.dataset.partStudy!] = { href: a.dataset.href!, title: a.dataset.title! };
  let busy = false; let open = false; let cancelled = false; let handle: { dispose: () => void } | null = null; let back: HTMLElement = opener;
  const inertOthers = (on: boolean) => { for (const el of document.body.children) if (el !== host) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } };
  const close = () => { if (!open) return; open = false; cancelled = true; handle = null; host.hidden = true; host.remove(); inertOthers(false); document.body.style.overflow = ''; back.focus(); };
  // Back and Forward leave the page, so the tour closes with it.
  addEventListener('popstate', () => { handle?.dispose(); close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && busy) { handle?.dispose(); close(); } });
  const enter = async (part?: string) => {
    if (busy || open) return; busy = true; open = true;
    cancelled = false; document.body.append(host); inertOthers(true); host.hidden = false; document.body.style.overflow = 'hidden';
    const note = document.createElement('p'); note.textContent = 'Loading the lab...'; note.style.cssText = 'margin:0;padding:24px;color:#f4f6ff;font:700 18px system-ui'; host.replaceChildren(note); host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'Loading the 3D tour. Press Escape to cancel.'); host.tabIndex = -1; host.focus();
    try {
      const m = await import('./adventure-tour.ts'); const h = await m.mountTour(host, { studies, onClose: close, part });
      if (cancelled) h.dispose(); else { handle = h; note.remove(); h.focus(); }
    } catch (e) { console.error(e); open = false; host.hidden = true; host.remove(); inertOthers(false); document.body.style.overflow = ''; unavailable(); }
    busy = false;
  };
  opener.addEventListener('click', () => { back = opener; void enter(); });
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-part-go]')) b.addEventListener('click', () => { back = b; void enter(b.dataset.partGo); });
  // A reader who comes for the page gets it (?text); everyone else lands in the tour. Read as text and Escape close it.
  if (!new URLSearchParams(location.search).has('text')) void enter();
}
