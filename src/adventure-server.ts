// The 3D server on /adventure: seven paper layers in one scene, and chapters that follow a flow through them.
// It loads only when a reader enters. Roles only: no real host, address or port.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FLOWS, LAYER_NAMES, describe, type Flow } from './adventure-data.ts';

type Put = [model: string, x: number, z: number, ry: number, sc: number];
/** Top to bottom, as the stack is drawn. Tags name a part and where it stands. */
const STACK: { id: string; colour: string; puts: Put[]; tags: [string, number][] }[] = [
  { id: 'change', colour: '#c8744a', puts: [['backup-shelf', -1.6, 0, 0, 1], ['object-crate', 1.4, .4, .3, 1], ['rack-server', 2.8, -.2, -.2, .9]], tags: [['Change log', -1.6], ['Change requests', 1.4], ['Review desk', 2.8]] },
  { id: 'observability', colour: '#86c49b', puts: [['rack-server', -2.4, 0, 0, .9], ['rack-server', -.9, 0, 0, .9], ['edge-router', 2.4, .3, -.4, 1.1]], tags: [['Monitoring', -2.4], ['Metrics', -.9], ['Alert relay', 2.4]] },
  { id: 'delivery', colour: '#dca994', puts: [['rack-server', -2.4, 0, 0, .9], ['object-crate', .4, .3, .2, 1], ['object-crate', 1.8, .2, -.3, 1], ['edge-router', 3, 0, 0, 1.1]], tags: [['Build runner', -2.4], ['Build artifacts', 1.1], ['Release gate', 3]] },
  { id: 'identity', colour: '#a99ad0', puts: [['edge-router', -2.6, 0, 0, 1.3], ['rack-server', 0, 0, 0, .9], ['edge-router', 2.4, .2, .3, 1.3]], tags: [['Edge gateways', -2.6], ['Login service', 0]] },
  { id: 'data', colour: '#6fa6dc', puts: [['database-drums', -2.4, 0, 0, 1.2], ['database-drums', -.6, .2, .3, 1.2], ['backup-shelf', 2.2, 0, 0, 1.1]], tags: [['Databases', -1.5], ['Backups', 2.2]] },
  { id: 'platform', colour: '#3f5a61', puts: [['rack-server', -2.6, 0, 0, .9], ['rack-server', -1.2, 0, 0, .9], ['object-crate', 1.2, .3, .2, 1], ['object-crate', 2.6, .1, -.2, 1]], tags: [['Cluster nodes', -1.9], ['Guest machines', 1.9]] },
  { id: 'hardware', colour: '#e0834a', puts: [['rack-server', -2.8, 0, 0, .9], ['rack-server', -1.4, 0, 0, .9], ['gpu-tower', 1.4, 0, 0, 1.2], ['edge-router', 3, .2, 0, 1.2]], tags: [['Server racks', -2.1], ['GPU machine', 1.4], ['Network gear', 3]] },
];
const GAP = 3.4, DZ = .3;
const yOf = (i: number) => -i * GAP;
const zOf = (i: number) => -i * DZ;

export interface ServerOpts { studies: Record<string, { href: string; title: string }>; onClose: () => void }

export async function mountServer(host: HTMLElement, opts: ServerOpts, start = 'change') {
  host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'The lab as a 3D server. Press Escape or Read as text for the page version.'); host.tabIndex = -1;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = () => host.clientWidth, H = () => host.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:manipulation'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
  let dead = false; let ro: ResizeObserver | undefined; const dl = new DRACOLoader();
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { dispose(); opts.onClose(); } };
  document.addEventListener('keydown', onKey);
  const dispose = () => { document.removeEventListener('keydown', onKey); if (dead) return; dead = true; renderer.setAnimationLoop(null); ro?.disconnect(); dl.dispose(); renderer.dispose(); renderer.forceContextLoss(); host.replaceChildren(); };
  try {
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a2a33'); scene.fog = new THREE.Fog('#0a2a33', 70, 130);
    scene.add(new THREE.HemisphereLight(0xdfeeff, 0x0a2a33, 1));
    const sun = new THREE.DirectionalLight(0xfff1dd, 2.4); sun.position.set(-5, 14, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 16, bottom: -26, near: 1, far: 60 }); sun.shadow.radius = 4; scene.add(sun);
    const mat = (c: string, r = .6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const rb = (w: number, h: number, d: number, c: string, rad = .05) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), mat(c)); m.castShadow = m.receiveShadow = true; return m; };
    dl.setDecoderPath('/adventure/draco/'); const gl = new GLTFLoader(); gl.setDRACOLoader(dl);
    const cache = new Map<string, Promise<THREE.Object3D>>();
    const model = (n: string) => { let p = cache.get(n); if (!p) { p = new Promise((res, rej) => gl.load(`/adventure/models/${n}.glb`, (g) => { g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true; }); res(g.scene); }, undefined, rej)); cache.set(n, p); } return p; };

    const layers: { g: THREE.Group; mats: THREE.MeshStandardMaterial[] }[] = [];
    const stackRoot = new THREE.Group(); scene.add(stackRoot);
    for (let i = 0; i < STACK.length; i++) {
      const L = STACK[i]!; const g = new THREE.Group(); g.position.set(0, yOf(i), zOf(i)); stackRoot.add(g);
      const slab = rb(8.4, .3, 3.6, '#1b5463', .12); slab.position.y = -.15; const rim = rb(8.5, .08, 3.7, L.colour, .04); rim.position.y = .02;
      const back = rb(8.4, 1.5, .16, '#2f6f7f', .05); back.position.set(0, .75, -1.75); const tab = rb(2.6, .5, .2, L.colour, .08); tab.position.set(-2.9, 1.55, -1.7);
      g.add(slab, rim, back, tab);
      const objs = await Promise.all(L.puts.map(async ([m, x, z, ry, sc]) => { const o = (await model(m)).clone(); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(sc); return o; }));
      objs.forEach((o) => g.add(o));
      const mats: THREE.MeshStandardMaterial[] = [];
      g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = (m.material as THREE.MeshStandardMaterial).clone(); mats.push(m.material as THREE.MeshStandardMaterial); } });
      layers.push({ g, mats });
    }
    // The change packet
    const pkt = new THREE.Group();
    pkt.add(new THREE.Mesh(new THREE.SphereGeometry(.28, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffd9a8' })), new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 16), new THREE.MeshBasicMaterial({ color: '#e0834a', transparent: true, opacity: .35 })));
    const pl = new THREE.PointLight(0xe0834a, 14, 5); pkt.add(pl); scene.add(pkt);
    const cam = new THREE.PerspectiveCamera(36, 1, .1, 200);
    const layerIndex = (id: string) => STACK.findIndex((s) => s.id === id);

    // State
    let flow: Flow | null = null; let stop = 0; let focus = layerIndex(start === 'change' ? 'change' : start);
    const packetAt = (i: number) => new THREE.Vector3(-.6, yOf(i) + 1.3, zOf(i) + .5);
    const camGoal = new THREE.Vector3(), lookGoal = new THREE.Vector3(); const camPos = new THREE.Vector3(), look = new THREE.Vector3(); const pkPos = packetAt(focus);
    const aim = (i: number) => { const asp = W() / Math.max(1, H()); const back = Math.max(22, 4.6 / Math.tan(Math.atan(Math.tan(THREE.MathUtils.degToRad(18)) * asp))); camGoal.set(0, yOf(i) + 5.2, zOf(i) + back); lookGoal.set(0, yOf(i) - .3, zOf(i)); };
    const fadeLayers = () => layers.forEach((l, i) => { const o = i === focus ? 1 : Math.abs(i - focus) === 1 ? .55 : .25; l.mats.forEach((m) => { m.transparent = o < 1; m.opacity = o; m.depthWrite = o === 1; }); });
    cam.aspect = 1;

    // HTML layer
    const lay = document.createElement('div'); lay.setAttribute('aria-hidden', 'true'); lay.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;font:700 13px system-ui'; host.appendChild(lay);
    const pill = (txt: string, bg = '#f4f6ff') => { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = `position:absolute;transform:translate(-50%,-50%);background:${bg};color:#0a2a33;border:2px solid #0a2a33;border-radius:20px;padding:6px 11px;white-space:nowrap;pointer-events:auto;cursor:pointer;touch-action:manipulation`; lay.appendChild(d); return d; };
    const layerTabs = STACK.map((s, i) => { const d = pill(LAYER_NAMES[s.id]!, '#f4e27a'); d.addEventListener('pointerdown', (e) => { e.stopPropagation(); flow = null; goLayer(i); showLayer(i); }); return { d, i }; });
    let partTags: { d: HTMLDivElement; v: THREE.Vector3 }[] = [];
    const buildTags = () => { partTags.forEach((t) => t.d.remove()); partTags = STACK[focus]!.tags.map(([n, x]) => { const d = pill(n); d.addEventListener('pointerdown', (e) => { e.stopPropagation(); const dd = describe(n); show(n, dd?.[0] ?? '', dd?.[1]); }); return { d, v: new THREE.Vector3(x, 2.4, zOf(focus) + .4).add(new THREE.Vector3(0, yOf(focus), 0)) }; }); };

    const card = document.createElement('div'); card.setAttribute('role', 'status'); card.style.cssText = 'position:absolute;left:10px;right:10px;bottom:10px;background:#f4f6ff;color:#0a2a33;border:3px solid #0a2a33;border-radius:14px;padding:10px 14px;font:15px/1.35 system-ui'; host.appendChild(card);
    const el = (tag: string, css: string, txt?: string) => { const e = document.createElement(tag); e.style.cssText = css; if (txt) e.textContent = txt; return e; };
    const btnCss = 'min-height:44px;padding:0 14px;border:2px solid #0a2a33;border-radius:12px;background:#0a2a33;color:#f4f6ff;font:700 15px system-ui';
    const show = (title: string, what: string, why?: string, extra?: HTMLElement[]) => {
      card.replaceChildren(el('strong', '', title)); card.append(document.createElement('br'), what);
      if (why) { const w = el('div', 'margin-top:6px'); w.append(el('strong', '', 'Why it matters: '), why); card.appendChild(w); }
      if (extra?.length) { const row = el('div', 'margin-top:8px;display:flex;gap:8px;flex-wrap:wrap'); row.append(...extra); card.appendChild(row); }
    };
    const btn = (label: string, fn: () => void) => { const b = el('button', btnCss, label) as HTMLButtonElement; b.type = 'button'; b.onclick = fn; return b; };
    const showLayer = (i: number) => { const id = STACK[i]!.id; const st = FLOWS.find((f) => f.study && f.stops.some((s) => s.layer === id)); show(`${LAYER_NAMES[id]} layer`, LAYER_BLURB[id] ?? '', undefined, st && opts.studies[st.id] ? [linkTo(opts.studies[st.id]!)] : []); };
    const linkTo = (s: { href: string; title: string }) => { const a = el('a', 'display:inline-flex;align-items:center;min-height:44px;color:#0a2a33;font:700 15px system-ui', `Case study: ${s.title}`) as HTMLAnchorElement; a.href = s.href; return a; };
    const goLayer = (i: number) => { focus = i; aim(i); fadeLayers(); buildTags(); if (still) { camPos.copy(camGoal); look.copy(lookGoal); } };

    // Top bar: chapter picker, Read as text
    const bar = el('div', 'position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;align-items:center'); host.appendChild(bar);
    const sel = el('select', 'flex:1;min-height:44px;border:2px solid #f4f6ff;border-radius:12px;background:#0a2a33;color:#f4f6ff;font:700 14px system-ui;padding:0 10px') as HTMLSelectElement; sel.setAttribute('aria-label', 'Chapter');
    sel.append(new Option('Explore the server', ''), ...FLOWS.map((f) => new Option(f.title, f.id)));
    bar.append(sel, btn('Read as text', () => { dispose(); opts.onClose(); }));
    bar.lastElementChild!.setAttribute('style', btnCss.replace('#0a2a33;color', '#0a2a33;color') + ';border-color:#f4f6ff');

    const playStop = (f: Flow, n: number) => {
      flow = f; stop = n; const s = f.stops[n]!; goLayer(layerIndex(s.layer));
      const nav: HTMLElement[] = [btn('Back', () => { if (stop > 0) playStop(f, stop - 1); }), btn(n === f.stops.length - 1 ? 'Done' : 'Next', () => { if (stop < f.stops.length - 1) playStop(f, stop + 1); else { flow = null; sel.value = ''; show(f.title, 'That is the end of this chapter. Pick another chapter, or tap a layer.'); } })];
      (nav[0] as HTMLButtonElement).disabled = n === 0;
      const st = f.study ? opts.studies[f.id] : undefined; if (st && n === f.stops.length - 1) nav.push(linkTo(st));
      show(`${f.title}: ${n + 1} of ${f.stops.length}, ${LAYER_NAMES[s.layer]}`, s.says, s.why, nav);
    };
    sel.addEventListener('change', () => { const f = FLOWS.find((x) => x.id === sel.value); if (f) playStop(f, 0); else { flow = null; showLayer(focus); } });

    // Interaction: tap a layer's slab area to focus it
    const ray = new THREE.Raycaster();
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
      for (const h of ray.intersectObjects(stackRoot.children, true)) { let o: THREE.Object3D | null = h.object; while (o && o.parent !== stackRoot) o = o.parent; const i = o ? layers.findIndex((l) => l.g === o) : -1; if (i >= 0) { flow = null; sel.value = ''; goLayer(i); showLayer(i); return; } }
    });

    const fit = () => { const w = W(), h = H(); if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); aim(focus); };
    fit(); camPos.copy(camGoal); look.copy(lookGoal); goLayer(focus); camPos.copy(camGoal); look.copy(lookGoal);
    if (still) pkPos.copy(packetAt(focus));
    ro = new ResizeObserver(fit); ro.observe(host);
    let last = performance.now();
    const frame = () => {
      if (!host.isConnected) { dispose(); return; }
      const n = performance.now(), dt = Math.min((n - last) / 1000, .1); last = n; const k = still ? 1 : 1 - Math.pow(.0015, dt);
      camPos.lerp(camGoal, k); look.lerp(lookGoal, k); cam.position.copy(camPos); cam.lookAt(look);
      pkPos.lerp(packetAt(focus), still ? 1 : 1 - Math.pow(.004, dt)); pkt.position.copy(pkPos); if (!still) { pkt.scale.setScalar(1 + Math.sin(n / 260) * .08); pl.intensity = 14 + Math.sin(n / 200) * 4; }
      renderer.render(scene, cam);
      const w = W(), h = H(); const v = new THREE.Vector3();
      for (const t of layerTabs) { v.set(-3.5, yOf(t.i) + .2, zOf(t.i) + 2.1).project(cam); const on = v.z < 1; t.d.style.display = on ? '' : 'none'; t.d.style.left = `${(v.x + 1) / 2 * w}px`; t.d.style.top = `${(1 - v.y) / 2 * h}px`; t.d.style.opacity = t.i === focus ? '1' : '.75'; }
      for (const t of partTags) { v.copy(t.v).project(cam); t.d.style.left = `${(v.x + 1) / 2 * w}px`; t.d.style.top = `${(1 - v.y) / 2 * h}px`; }
      (window as unknown as { __roomReady?: boolean }).__roomReady = true;
    };
    renderer.setAnimationLoop(frame);
    showLayer(focus);
    return { dispose, playStop: (id: string) => { const f = FLOWS.find((x) => x.id === id); if (f) { sel.value = id; playStop(f, 0); } } };
  } catch (e) { dispose(); throw e; }
}

const LAYER_BLURB: Record<string, string> = {
  hardware: 'The physical machines everything else stands on. If this layer fails, every layer above it fails too.',
  platform: 'The cluster and the guests it runs. Each guest is declared in code, so it can be rebuilt the same way every time.',
  data: 'Databases, storage and backups. The one layer that cannot be rebuilt from code, so it gets the most care.',
  identity: 'The front door and the login. One checked entrance sits in front of the lab’s web tools.',
  delivery: 'How a change gets from an idea to running: built, tested, then released. Reads run free and writes wait for a tap.',
  observability: 'How the lab tells you it is healthy: monitoring, metrics, logs and alerts.',
  change: 'Every change has an ID, a reason, a risk and a way back, so you can see where it landed.',
};
