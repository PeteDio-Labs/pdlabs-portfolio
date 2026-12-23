// The tour on /adventure: a brain over the server, one step per region, with a wire to the part that region runs.
// It loads only when a reader enters. Roles only: no real host, address or port.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PARTS } from './adventure-data.ts';
import { buildBrain } from './adventure-brain.ts';

export interface TourOpts { studies: Record<string, { href: string; title: string }>; onClose: () => void; part?: string }

const INK = '#061a20', PAPER = '#e9eeee', ACCENT = '#e0834a', PALE = '#b4cdd2';
/** The units in the rack, top to bottom: the region that runs each, where its middle is and how tall it is. */
const UNITS: [id: string, y: number, h: number, fans: number][] = [
  ['cortex', -4.45, 1.45, 2], ['thalamus', -5.63, .68, 0], ['hippocampus', -6.41, .68, 0], ['callosum', -7.19, .68, 0], ['cerebellum', -7.97, .68, 0], ['occipital', -8.98, 1.1, 1],
];
const RACK = { x: 1.55, w: 5.7 };
/** Where each server part stands. The cloud is outside the rack. */
const SPOT: Record<string, [x: number, y: number]> = { prefrontal: [-3.95, -5.6], ...Object.fromEntries(UNITS.map(([id, y]) => [id, [RACK.x, y] as [number, number]])) };
/** Units wired from the right side, so their wires do not cross the rack. */
const RIGHT = ['cerebellum', 'occipital'];
/** The box the camera has to keep in view: the brain on top, the server under it. */
const VIEW = { left: -5.35, right: 5.35, top: 3.4, bottom: -10 };

export async function mountTour(host: HTMLElement, opts: TourOpts) {
  host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'The lab is a brain: a 3D tour. Press Escape or Read as text for the page version.'); host.tabIndex = -1;
  // The site's motion switch decides (it starts off when the device asks for reduced motion). The button here pauses or plays.
  let still = document.documentElement.dataset.motion === 'off' || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:manipulation'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
  let dead = false; let ro: ResizeObserver | undefined;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { dispose(); opts.onClose(); return; }
    // Tab stays inside the open tour and wraps at both ends.
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]')]; const i = all.indexOf(document.activeElement as HTMLElement);
    const edge = e.shiftKey ? i <= 0 : i === -1 || i === all.length - 1;
    if (edge && all.length) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0]!.focus(); }
  };
  document.addEventListener('keydown', onKey);
  const dispose = () => { document.removeEventListener('keydown', onKey); if (dead) return; dead = true; renderer.setAnimationLoop(null); ro?.disconnect(); renderer.dispose(); renderer.forceContextLoss(); host.replaceChildren(); };
  try {
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a2a33');
    scene.add(new THREE.HemisphereLight(0xeef6ff, 0x123a45, 1.5));
    const sun = new THREE.DirectionalLight(0xfff1dd, 2.1); sun.position.set(-6, 9, 10); scene.add(sun);
    const { group: brain, regions } = buildBrain(); scene.add(brain);

    // The server: the cloud planner, and one rack that holds everything else.
    const mats: Record<string, THREE.MeshStandardMaterial[]> = {};
    const mat = (c: string, r = .6, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: metal });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z = 0, part?: string) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (part) o.userData.part = part; scene.add(o); return o; };
    /** A surface that lights up with its part. */
    const lit = (id: string) => { const m = mat(PAPER); (mats[id] ??= []).push(m); return m; };
    for (const [dx, dy, r] of [[-.6, -.1, .5], [0, .2, .7], [.65, -.1, .5]] as const) add(new THREE.SphereGeometry(r, 24, 18), lit('prefrontal'), SPOT.prefrontal![0] + dx, SPOT.prefrontal![1] + dy, 0, 'prefrontal');

    // Frame: a back panel, four posts with mounting holes, a top and a foot.
    const top = UNITS[0]![1] + UNITS[0]![2] / 2 + .28, foot = UNITS.at(-1)![1] - UNITS.at(-1)![2] / 2 - .22, tall = top - foot, mid = (top + foot) / 2;
    const steel = mat('#2b4a53', .35, .5), dark = mat('#0d2a33', .8), glow = new THREE.MeshBasicMaterial({ color: '#7ee0a8' }), idle = mat('#3f5a61');
    add(new THREE.BoxGeometry(RACK.w + .5, tall, .1), dark, RACK.x, mid, -1);
    for (const side of [-1, 1]) {
      const x = RACK.x + side * (RACK.w / 2 + .2);
      for (const z of [-.85, .45]) add(new RoundedBoxGeometry(.24, tall, .24, 2, .04), steel, x, mid, z);
      for (let y = foot + .2; y < top - .1; y += .24) add(new THREE.BoxGeometry(.08, .08, .02), dark, x, y, .58);
    }
    for (const y of [top, foot]) add(new RoundedBoxGeometry(RACK.w + .75, .2, 1.6, 2, .05), steel, RACK.x, y, -.2);

    for (const [id, y, h, fans] of UNITS) {
      add(new RoundedBoxGeometry(RACK.w, h, 1.1, 3, .07), lit(id), RACK.x, y, -.15, id);
      const front = .41;
      // Rack ears with screws, a power light and a drive light on every unit.
      for (const side of [-1, 1]) for (const dy of [-1, 1]) add(new THREE.SphereGeometry(.05, 10, 8), steel, RACK.x + side * (RACK.w / 2 - .14), y + dy * (h / 2 - .14), front, id);
      add(new THREE.SphereGeometry(.07, 12, 10), glow, RACK.x - RACK.w / 2 + .42, y + .1, front, id);
      add(new THREE.SphereGeometry(.05, 12, 10), idle, RACK.x - RACK.w / 2 + .42, y - .12, front, id);
      if (fans) {
        // Graphics cards: one round fan each, with blades.
        for (let i = 0; i < fans; i++) {
          const x = RACK.x + RACK.w / 2 - .75 - i * .95;
          add(new THREE.CircleGeometry(.4, 32), dark, x, y, front + .01, id);
          add(new THREE.TorusGeometry(.41, .04, 8, 36), steel, x, y, front + .02, id);
          for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const b = add(new THREE.PlaneGeometry(.27, .11), idle, x + Math.cos(a) * .2, y + Math.sin(a) * .2, front + .025, id); b.rotation.z = a + .5; }
          add(new THREE.CircleGeometry(.09, 16), steel, x, y, front + .04, id);
        }
      } else {
        // Drive bays on the right.
        for (let i = 0; i < 4; i++) add(new RoundedBoxGeometry(.26, h - .28, .04, 2, .02), dark, RACK.x + RACK.w / 2 - .45 - i * .33, y, front, id);
      }
    }

    // One wire per region, from the brain to its part. Dots run along the lit one.
    const wires = PARTS.map((part) => {
      const a = regions[part.id]!.at; const [x, y] = SPOT[part.id]!;
      const rack = part.id !== 'prefrontal'; const side = RIGHT.includes(part.id) ? 1 : -1;
      const end = new THREE.Vector3(rack ? RACK.x + side * (RACK.w / 2) : x, rack ? y : y + 1, .7);
      // Each unit is reached from its side of the rack, in its own lane, so a wire does not cross the units above.
      const lane = side < 0 ? -1.75 - PARTS.indexOf(part) * .09 : 4.95 + (PARTS.indexOf(part) - 5) * .2;
      const pts = rack ? [a, new THREE.Vector3(lane, -2.9, 2.2), new THREE.Vector3(lane, y, 1), end] : [a, new THREE.Vector3((a.x + x) / 2 - .5, (a.y + end.y) / 2, 2.4), end];
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .2);
      const m = new THREE.MeshBasicMaterial({ color: PALE, transparent: true, opacity: .25 });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, .05, 8), m);
      const head = new THREE.Mesh(new THREE.ConeGeometry(.17, .36, 12), m); head.position.copy(end); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(1));
      scene.add(tube, head);
      return { curve, m };
    });
    const dots = [0, 1, 2].map(() => { const d = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffd9a8' })); scene.add(d); return d; });

    // HTML over the canvas: the title, the labels and the card.
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, css: string, txt?: string) => { const e = document.createElement(tag); e.style.cssText = css; if (txt) e.textContent = txt; return e; };
    const lay = el('div', 'position:absolute;inset:0;pointer-events:none;overflow:hidden'); lay.setAttribute('aria-hidden', 'true'); host.appendChild(lay);
    const label = (text: string, css: string) => { const d = el('div', `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;text-align:center;${css}`, text); lay.appendChild(d); return d; };
    const tags = PARTS.map((p, i) => ({
      badge: label(String(i + 1), `width:22px;height:22px;line-height:22px;border-radius:50%;background:${INK};color:${PAPER};border:1.5px solid ${PAPER};font:700 12px system-ui`),
      name: label(p.tag.filter(Boolean).join('\n'), `white-space:pre;color:${INK};background:${PAPER};border:2px solid ${INK};border-radius:6px;padding:0 5px;font:700 11.5px/1.2 system-ui`),
    }));

    const head = el('div', 'position:absolute;top:0;left:0;right:0;display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:12px 14px');
    const title = el('div', `color:${PAPER}`); const sub = el('div', `color:${PALE};font:500 13px/1.35 system-ui;margin-top:2px`, 'Each region runs one part of the server.');
    title.append(el('div', 'font:800 22px/1.1 system-ui', 'The lab is a brain'), sub);
    const btnCss = `flex:none;min-height:44px;padding:0 14px;border:2px solid ${INK};border-radius:10px;box-shadow:2px 2px 0 ${INK};background:${PAPER};color:${INK};font:700 14px system-ui;cursor:pointer`;
    const btn = (text: string, fn: () => void) => { const b = el('button', btnCss, text); b.type = 'button'; b.onclick = fn; return b; };
    const tools = el('div', 'display:flex;flex-direction:column;gap:8px;align-items:stretch');
    const motion = btn(still ? 'Play motion' : 'Pause motion', () => { still = !still; motion.textContent = still ? 'Play motion' : 'Pause motion'; });
    tools.append(btn('Read as text', () => { dispose(); opts.onClose(); }), motion); head.append(title, tools); host.appendChild(head);

    const panel = el('div', 'position:absolute;left:10px;right:10px;bottom:10px;display:flex;flex-direction:column;gap:8px');
    const count = el('div', `flex:1;text-align:center;color:${PAPER};font:700 14px system-ui`);
    let at = Math.max(0, PARTS.findIndex((p) => p.id === opts.part));
    const prev = btn('Back', () => go(at - 1)), next = btn('Next', () => go(at + 1)); next.style.background = ACCENT;
    const stepper = el('div', 'display:flex;gap:8px;align-items:center'); stepper.append(prev, count, next);
    const card = el('section', `background:${PAPER};color:${INK};border:3px solid ${INK};border-radius:12px;box-shadow:4px 4px 0 #6fa6dc;padding:10px 12px 12px;box-sizing:border-box;height:min(250px,36vh);overflow:auto`); card.setAttribute('aria-live', 'polite'); card.setAttribute('aria-label', 'This part of the brain'); card.tabIndex = 0;
    // The card keeps one height and Back and Next sit under it at the bottom, so nothing moves from step to step.
    panel.append(card, stepper); host.appendChild(panel);

    const go = (n: number) => {
      at = (n + PARTS.length) % PARTS.length; const p = PARTS[at]!;
      count.textContent = `Part ${at + 1} of ${PARTS.length}`;
      const h = el('h2', 'margin:0;font:800 21px/1.15 system-ui', p.name); const role = el('span', 'color:#8c3f12;font:700 13px system-ui', p.role);
      const top = el('div', 'display:flex;gap:8px;align-items:baseline;flex-wrap:wrap'); top.append(h, role);
      const fact = (k: string, v: string) => { const d = el('div', 'color:#3f5a61;font:500 13px/1.45 system-ui', `${k}: `); d.append(el('strong', `color:${INK}`, v)); return d; };
      card.replaceChildren(top, el('p', 'margin:4px 0 6px;font:400 15px/1.35 system-ui', p.body), fact('Runs on', p.runs), fact('Skill', p.skill));
      const study = opts.studies[p.id];
      if (study) { const a = el('a', `display:inline-flex;align-items:center;min-height:44px;color:${INK};font:700 14px system-ui`, `Case study: ${study.title}`); a.href = study.href; a.addEventListener('click', () => { dispose(); opts.onClose(); }); card.appendChild(a); }
      card.scrollTop = 0;
      const inside = regions[p.id]!.inside;
      for (const [id, r] of Object.entries(regions)) {
        const on = id === p.id;
        // Outer lobes go see-through when the lit region is inside; inside regions hide unless lit.
        const o = on ? 1 : r.inside ? (inside ? .25 : 0) : inside ? .12 : .34;
        for (const m of r.mats) { m.transparent = o < 1; m.needsUpdate = true; m.opacity = o; m.depthWrite = o === 1; m.visible = o > 0; m.emissive.set(on ? r.mats[0]!.color : '#000000'); m.emissiveIntensity = on ? .28 : 0; }
      }
      for (const [id, list] of Object.entries(mats)) for (const m of list) m.color.set(id === p.id ? ACCENT : id === 'prefrontal' ? '#8fa9b0' : '#5f7f88');
      wires.forEach((w, i) => { const on = i === at; w.m.color.set(on ? ACCENT : PALE); w.m.opacity = on ? 1 : .18; });
      tags.forEach((t, i) => { const on = i === at; t.badge.style.background = on ? ACCENT : INK; t.badge.style.color = on ? INK : PAPER; t.name.style.background = on ? ACCENT : PAPER; });
      place();
    };

    // The camera frames the scene in the space the title and the card leave free: under the title on a phone, beside the card when wide.
    const cam = new THREE.PerspectiveCamera(30, 1, .1, 200);
    const fit = () => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      // Side by side on a wide screen and on a phone held sideways, where a card under the drawing would cover the buttons.
      const sideways = w > h && h < 500, wide = w >= 820 || sideways;
      const panelW = Math.min(380, Math.round(w * .5));
      panel.style.left = wide ? 'auto' : '10px'; panel.style.width = wide ? `${panelW}px` : 'auto';
      renderer.setSize(w, h, false);
      // A short screen puts the two buttons in a row under the title, to leave the drawing its room.
      const short = (h < 700 && !wide) || sideways; head.style.flexDirection = short ? 'column' : 'row'; head.style.alignItems = short ? 'stretch' : 'flex-start'; tools.style.flexDirection = short ? 'row' : 'column'; sub.style.display = short ? 'none' : '';
      head.style.right = sideways ? `${panelW + 10}px` : '0';
      for (const b of tools.children) (b as HTMLElement).style.flex = short ? '1' : 'none';
      card.style.height = sideways ? `${Math.min(250, h - 90)}px` : short ? '216px' : 'min(250px,36vh)';
      const top = head.offsetHeight, bottom = wide ? 0 : panel.offsetHeight + 16, right = wide ? panelW + 20 : 0;
      const freeW = Math.max(100, w - right), freeH = Math.max(100, h - top - bottom);
      const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const dist = Math.max((VIEW.top - VIEW.bottom) / 2 / t * (h / freeH), (VIEW.right - VIEW.left) / 2 / t * (h / freeW));
      const midY = (VIEW.top + VIEW.bottom) / 2; cam.position.set(0, midY, dist); cam.lookAt(0, midY, 0); cam.aspect = w / h;
      cam.setViewOffset(w, h, right / 2, (bottom - top) / 2, w, h); cam.updateProjectionMatrix();
      place();
    };
    const v = new THREE.Vector3();
    const put = (d: HTMLElement, x: number, y: number, z: number) => { v.set(x, y, z).project(cam); d.style.left = `${(v.x + 1) / 2 * host.clientWidth}px`; d.style.top = `${(1 - v.y) / 2 * host.clientHeight}px`; };
    const place = () => {
      cam.updateMatrixWorld();
      // Names scale with the drawing. On a very small screen only the lit part keeps its name.
      const px = Math.abs(v.set(0, 0, 0).project(cam).y - v.set(0, 1, 0).project(cam).y) / 2 * host.clientHeight;
      tags.forEach((t, i) => { t.name.style.fontSize = `${Math.min(12, Math.max(9, px * .34))}px`; t.name.style.display = px >= 17 || i === at ? '' : 'none'; t.badge.style.transform = `translate(-50%,-50%) scale(${Math.min(1, Math.max(.7, px / 34))})`; });
      PARTS.forEach((p, i) => {
        const r = regions[p.id]!; put(tags[i]!.badge, r.at.x, r.at.y, r.at.z + .3);
        tags[i]!.badge.style.display = !r.inside || i === at ? '' : 'none';
        const [x, y] = SPOT[p.id]!; const unit = UNITS.find((u) => u[0] === p.id);
        // A unit's name sits on its faceplate, clear of the fans or drive bays on the right.
        put(tags[i]!.name, unit ? x - (unit[3] === 2 ? .95 : .3) : x, unit ? y : y - 1.05, .5);
      });
    };

    // Tap a region or a part to jump to it.
    const ray = new THREE.Raycaster();
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
      for (const hit of ray.intersectObjects(scene.children, true)) { const id = hit.object.userData.part as string | undefined; const m = (hit.object as THREE.Mesh).material as THREE.Material; if (id && m.visible && m.opacity > .2) { go(PARTS.findIndex((p) => p.id === id)); return; } }
    });

    fit(); go(at); fit();
    ro = new ResizeObserver(fit); ro.observe(host); ro.observe(panel);
    let clock = 0, last = 0;
    renderer.setAnimationLoop((ms) => {
      if (!host.isConnected) { dispose(); return; }
      if (!still) clock += Math.min(ms - last, 100) / 1000;
      last = ms; const t = clock;
      brain.rotation.y = Math.sin(t * .5) * .09;
      dots.forEach((d, i) => d.position.copy(wires[at]!.curve.getPoint((i / 3 + t * .25) % 1)));
      renderer.render(scene, cam);
      (window as unknown as { __roomReady?: boolean }).__roomReady = true;
    });
    return { dispose, focus: () => next.focus({ preventScroll: true }) };
  } catch (e) { dispose(); throw e; }
}
