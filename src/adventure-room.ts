// The walkable Data room on /adventure. It loads only when a reader presses Enter, as its own chunk with three.js.
// Roles only: every label and card names a role, never a real host, address or port.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type Info = [string, string];
export const ROOM_PARTS: Record<string, Info> = {
  'database-drums': ['Databases', 'Where the lab keeps its records. Backed up every night.'],
  'object-crate': ['Object storage', 'Files and archives, stored as crates.'],
  'gpu-tower': ['GPU worker', 'Runs the model jobs, at night only.'],
  'backup-shelf': ['Backups', 'Copies kept off the main machines.'],
  'rack-server': ['Server rack', 'A machine that runs lab services.'],
  'edge-router': ['Edge', 'Where traffic enters the lab.'],
};

type Put = [model: string, x: number, z: number, ry: number, sc: number, name?: string, text?: string];
type Room = { label: string; puts: Put[]; tags: [string, number, number, number][] };
const H = Math.PI / 2;
export const ROOMS: Record<string, Room> = {
  hardware: { label: 'Hardware', puts: [['rack-server', -4.3, -1.6, H, 1, 'Server rack', 'Physical machines in a rack.'], ['rack-server', -4.3, .2, H, 1, 'Server rack', 'Physical machines in a rack.'], ['rack-server', -4.3, 2.0, H, 1, 'Server rack', 'Physical machines in a rack.'], ['gpu-tower', 3.2, -2.4, -.3, 1.5, 'GPU machine', 'A workstation with a graphics card for model jobs.'], ['edge-router', 0, -3.5, 0, 1.4, 'Network gear', 'Switch and router that tie the machines together.']], tags: [['Server racks', -4.3, 3.1, .2], ['GPU machine', 3.2, 2.8, -2.4], ['Network gear', 0, 2.2, -3.5]] },
  platform: { label: 'Platform', puts: [['rack-server', -3.2, -2.8, 0, 1, 'Cluster node', 'One machine of the cluster that runs everything above it.'], ['rack-server', -1.4, -2.8, 0, 1, 'Cluster node', 'One machine of the cluster that runs everything above it.'], ['rack-server', .4, -2.8, 0, 1, 'Cluster node', 'One machine of the cluster that runs everything above it.'], ['object-crate', -3.6, 1.2, .2, 1.3, 'Guest machine', 'A small virtual machine that runs one service.'], ['object-crate', -3.6, 2.9, -.3, 1.3, 'Guest machine', 'A small virtual machine that runs one service.'], ['object-crate', -2, 2.2, .5, 1.3, 'Guest machine', 'A small virtual machine that runs one service.']], tags: [['Cluster nodes', -1.4, 2.4, -2.8], ['Guest machines', -3, 1.6, 2]] },
  data: { label: 'Data', puts: [['database-drums', -3.2, -2.6, 0, 1.5], ['database-drums', -1.6, -2.8, .4, 1.5], ['gpu-tower', 3.4, -2.4, -.3, 1.5], ['backup-shelf', 0, -3.55, 0, 1.6], ['rack-server', -4.3, -.4, H, 1], ['edge-router', 4.1, .8, -H, 1.3], ['object-crate', -3.6, 1.2, .2, 1.3], ['object-crate', -3.6, 2.9, -.3, 1.3], ['object-crate', -2, 2.2, .5, 1.3]], tags: [['Databases', -2.4, 2.4, -2.7], ['Object storage', -3.4, 1.5, 1.9], ['GPU worker', 3.4, 2.8, -2.4], ['Backups', 0, 3.1, -3.6], ['Server rack', -4.2, 3.1, -.2], ['Edge', 4.1, 1.6, .8]] },
  identity: { label: 'Identity and edge', puts: [['edge-router', 3.6, -1.2, -H, 1.6, 'Edge gateway', 'The front door: every visit to the lab enters here.'], ['edge-router', 3.6, 1.4, -H, 1.6, 'Edge gateway', 'The front door: every visit to the lab enters here.'], ['rack-server', -3.2, -2.8, 0, 1, 'Login service', 'Checks who you are before it lets you in.'], ['rack-server', -1.4, -2.8, 0, 1, 'Login service', 'Checks who you are before it lets you in.']], tags: [['Edge gateways', 3.6, 1.8, .1], ['Login service', -2.3, 2.4, -2.8]] },
  delivery: { label: 'Delivery', puts: [['rack-server', -3.2, -2.8, 0, 1, 'Build runner', 'Builds and tests each change before it ships.'], ['object-crate', -3.6, 1.0, .2, 1.3, 'Build artifact', 'A finished package ready to release.'], ['object-crate', -3.6, 2.7, -.3, 1.3, 'Build artifact', 'A finished package ready to release.'], ['object-crate', -2, 1.9, .5, 1.3, 'Build artifact', 'A finished package ready to release.'], ['edge-router', 3.8, 0, -H, 1.5, 'Release gate', 'Only reviewed changes pass through.']], tags: [['Build runner', -3.2, 2.4, -2.8], ['Build artifacts', -3, 1.6, 1.9], ['Release gate', 3.8, 1.9, 0]] },
  observability: { label: 'Observability', puts: [['rack-server', -3.2, -2.8, 0, 1, 'Monitoring', 'Watches every service and checks it is up.'], ['rack-server', -1.4, -2.8, 0, 1, 'Metrics store', 'Keeps the numbers that show how the lab is doing.'], ['backup-shelf', 1.6, -3.55, 0, 1.6, 'Log archive', 'Every log line, kept for searching later.'], ['edge-router', 4, .6, -H, 1.3, 'Alert relay', 'Sends an alert when something needs a person.']], tags: [['Monitoring', -3.2, 2.4, -2.8], ['Metrics', -1.4, 2.4, -2.8], ['Log archive', 1.6, 3.1, -3.6], ['Alert relay', 4, 1.6, .6]] },
  change: { label: 'Change', puts: [['backup-shelf', -2.4, -3.55, 0, 1.6, 'Change log', 'A record of every change, with who asked and why.'], ['object-crate', -3.6, 1.0, .2, 1.3, 'Change request', 'One planned change, with its scope and risk.'], ['object-crate', -3.6, 2.7, -.3, 1.3, 'Change request', 'One planned change, with its scope and risk.'], ['rack-server', 3.2, -2.6, -.3, 1, 'Review desk', 'Where a change is checked before it merges.']], tags: [['Change log', -2.4, 3.1, -3.6], ['Change requests', -3.3, 1.6, 1.9], ['Review desk', 3.2, 2.4, -2.6]] },
};

export interface RoomOpts { studies: Record<string, { href: string; title: string }>; onClose: () => void }
export const DOORS: [string, string][] = [['hardware', 'Hardware'], ['platform', 'Platform'], ['data', 'Data'], ['identity', 'Identity and edge'], ['delivery', 'Delivery'], ['observability', 'Observability'], ['change', 'Change']];
const DOOR_COLOURS = ['#e0834a', '#3f5a61', '#6fa6dc', '#a99ad0', '#dca994', '#86c49b', '#c8744a'];

export async function mountRoom(host: HTMLElement, first = 'lobby', opts?: RoomOpts) {
  host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'The lab as a 3D world. Press Escape or Read as text for the page version.'); host.tabIndex = -1;
  const W = () => host.clientWidth, H = () => host.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:manipulation'; cv.setAttribute('aria-hidden', 'true');
  host.appendChild(cv);
  let dead = false; let ro: ResizeObserver | undefined; const dl = new DRACOLoader();
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { dispose(); opts?.onClose(); } };
  document.addEventListener('keydown', onKey);
  const dispose = () => { document.removeEventListener('keydown', onKey); if (dead) return; dead = true; renderer.setAnimationLoop(null); ro?.disconnect(); dl.dispose(); renderer.dispose(); renderer.forceContextLoss(); host.replaceChildren(); };
  try {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a2a33');
  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x0a2a33, 1.0));
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.6); sun.position.set(-6, 10, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sun.shadow.radius = 4; scene.add(sun);
  const mat = (c: string, r = .5) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const rb = (w: number, h: number, d: number, c: string, rad = .07) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), mat(c)); m.castShadow = m.receiveShadow = true; return m; };
  const at = (o: THREE.Object3D, x: number, y: number, z: number) => { o.position.set(x, y, z); scene.add(o); return o; };
  at(rb(10, .4, 8, '#1b5463', .1), 0, -.2, 0); at(rb(10, 3.4, .3, '#2f6f7f', .06), 0, 1.7, -4); at(rb(.3, 3.4, 8, '#25606f', .06), -5, 1.7, 0);
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, .04, 48), mat('#c8744a', .8)); rug.position.set(1.2, .02, 1.2); rug.receiveShadow = true; scene.add(rug);

  dl.setDecoderPath('/adventure/draco/'); const gl = new GLTFLoader(); gl.setDRACOLoader(dl);
  const load = (n: string) => new Promise<THREE.Object3D>((res, rej) => gl.load(`/adventure/models/${n}.glb`, (g) => { g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true; }); res(g.scene); }, undefined, rej));
  const cache = new Map<string, Promise<THREE.Object3D>>();
  const model = (n: string) => { let p = cache.get(n); if (!p) { p = load(n); cache.set(n, p); } return p; };
  const roomGroup = new THREE.Group(); scene.add(roomGroup);
  let current = 'lobby';
  const av = new THREE.Group();
  const body = (await model('standing-figure')).clone(); body.scale.setScalar(1.1); av.add(body); at(av, 2.2, 0, 3.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .05, 8, 40), new THREE.MeshBasicMaterial({ color: '#e0834a' })); ring.rotation.x = Math.PI / 2; at(ring, 1.4, .05, .9);

  const cam = new THREE.PerspectiveCamera(40, 1, .1, 80);
  const fit = () => { const w = W(), h = H(); if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; const dist = Math.max(21, 5.5 / Math.tan(Math.atan(Math.tan(THREE.MathUtils.degToRad(20)) * cam.aspect))); const cx = current === 'lobby' ? 0 : -.7; cam.position.set(cx + dist * .52, dist * .52, -.2 + dist * .72); cam.lookAt(cx, .6, -.2); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  fit();
  const lay = document.createElement('div'); lay.setAttribute('aria-hidden', 'true'); lay.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;font:700 13px system-ui'; host.appendChild(lay);
  let tags: { d: HTMLDivElement; v: THREE.Vector3 }[] = [];
  const setRoom = async (id: string) => {
    const lobby = id === 'lobby'; const r = lobby ? { label: 'Lobby', puts: [] as Put[], tags: DOORS.map(([, l], i): [string, number, number, number] => [`${i + 1}`, -3.3 + i * 1.1, 2.9, -3.6]) } : ROOMS[id]; if (!r) return;
    const objs = await Promise.all(r.puts.map(async ([n, x, z, ry, sc, name, text]) => { const o = (await model(n)).clone(); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(sc); const info = name ? [name, text ?? ''] : ROOM_PARTS[n]; if (info) o.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.userData.part = { n: info[0], t: info[1] }; }); return o; }));
    if (dead) return;
    roomGroup.clear(); objs.forEach((o) => roomGroup.add(o));
    if (lobby) DOORS.forEach(([rid, label], i) => { const g = new THREE.Group(); const f = rb(.95, 2.5, .3, DOOR_COLOURS[i], .08); f.position.y = 1.25; const d = rb(.62, 2.1, .12, '#0a2a33', .05); d.position.set(0, 1.05, .16); g.add(f, d); g.position.set(-3.3 + i * 1.1, 0, -3.7); g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.userData.part = { n: `${i + 1}. ${label}`, t: `Door to the ${label} room.`, go: rid }; }); roomGroup.add(g); });
    current = id; back.hidden = lobby; fit(); lay.replaceChildren(); card.style.visibility = 'hidden';
    tags = r.tags.map(([t, x, y, z]) => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:absolute;transform:translate(-50%,-50%);background:#f4f6ff;color:#0a2a33;border:2px solid #0a2a33;border-radius:20px;padding:2px 9px;white-space:nowrap'; lay.appendChild(d); return { d, v: new THREE.Vector3(x, y, z) }; });
    rebuildKb(id, lobby ? DOORS.map(([rid, l], i): [string, string, string | undefined] => [`${i + 1}. ${l}`, `Door to the ${l} room.`, rid]) : [...new Map(r.puts.map((p): [string, [string, string, string | undefined]] => { const info = p[5] ? [p[5], p[6] ?? ''] : ROOM_PARTS[p[0]]; return [info?.[0] ?? p[0], [info?.[0] ?? p[0], info?.[1] ?? '', undefined]]; })).values()]);
    title.textContent = lobby ? 'The lab: seven doors' : `${r.label} room`; goal = new THREE.Vector3(2.2, 0, 3.2); av.position.set(2.2, 0, 3.2);
  };
  const card = document.createElement('div'); card.setAttribute('role', 'status'); card.style.cssText = 'position:absolute;left:10px;right:10px;bottom:10px;pointer-events:auto;background:#f4f6ff;color:#0a2a33;border:3px solid #0a2a33;border-radius:14px;padding:10px 14px;font:15px/1.35 system-ui;visibility:hidden'; host.appendChild(card);
  const show = (n: string, t: string, go?: string) => {
    card.innerHTML = ''; const b = document.createElement('strong'); b.textContent = n; card.append(b, document.createElement('br'), t);
    const row = document.createElement('div'); row.style.cssText = 'margin-top:8px;display:flex;gap:8px;flex-wrap:wrap';
    const btn = (label: string, fn: () => void) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = label; e.style.cssText = 'min-height:44px;padding:0 14px;border:2px solid #0a2a33;border-radius:12px;background:#0a2a33;color:#f4f6ff;font:700 15px system-ui'; e.onclick = fn; row.appendChild(e); };
    if (go) btn(`Enter the ${DOORS.find((d) => d[0] === go)?.[1] ?? ''} room`, () => { void setRoom(go); });
    else { const st = opts?.studies[current]; if (st) { const a = document.createElement('a'); a.href = st.href; a.textContent = `Case study: ${st.title}`; a.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;color:#0a2a33;font:700 15px system-ui'; row.appendChild(a); } }
    if (row.childElementCount) card.appendChild(row);
    card.style.visibility = 'visible';
  };

  const title = document.createElement('div'); title.style.cssText = 'position:absolute;top:10px;left:10px;background:#f0c4ae;color:#0a2a33;font:800 15px system-ui;padding:5px 12px;border:2px solid #f4f6ff;border-radius:10px;pointer-events:none'; host.appendChild(title);
  const bar = document.createElement('div'); bar.style.cssText = 'position:absolute;top:10px;right:10px;display:flex;gap:8px'; host.appendChild(bar);
  const mk = (label: string, fn: () => void) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = label; e.style.cssText = 'min-height:44px;padding:0 14px;border:2px solid #f4f6ff;border-radius:12px;background:#0a2a33;color:#f4f6ff;font:700 14px system-ui'; e.onclick = fn; bar.appendChild(e); return e; };
  const KB_HIDE = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
  const kb = document.createElement('nav'); kb.setAttribute('aria-label', 'Rooms and parts, by keyboard'); kb.style.cssText = KB_HIDE; host.appendChild(kb);
  kb.addEventListener('focusin', () => { kb.style.cssText = 'position:absolute;left:10px;top:64px;right:10px;max-height:55%;overflow:auto;background:#f4f6ff;color:#0a2a33;border:3px solid #0a2a33;border-radius:14px;padding:10px'; });
  kb.addEventListener('focusout', () => setTimeout(() => { if (!kb.contains(document.activeElement)) kb.style.cssText = KB_HIDE; }, 0));
  const kbBtn = (label: string, fn: () => void) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = label; e.style.cssText = 'min-height:44px;margin:2px 6px 2px 0;padding:0 12px;border:2px solid #0a2a33;border-radius:10px;background:#fff;color:#0a2a33;font:600 14px system-ui'; e.onclick = fn; return e; };
  const rebuildKb = (id: string, names: [string, string, string | undefined][]) => {
    kb.replaceChildren(); const h1 = document.createElement('p'); h1.style.cssText = 'margin:0 0 4px;font:700 14px system-ui'; h1.textContent = 'Go to a room'; kb.appendChild(h1);
    kb.append(kbBtn('Lobby', () => { void setRoom('lobby'); }), ...DOORS.map(([rid, l]) => kbBtn(l, () => { void setRoom(rid); })));
    if (names.length) { const h2 = document.createElement('p'); h2.style.cssText = 'margin:8px 0 4px;font:700 14px system-ui'; h2.textContent = id === 'lobby' ? 'Doors' : 'Parts in this room'; kb.appendChild(h2); kb.append(...names.map(([n, t, go]) => kbBtn(n, () => show(n, t, go)))); }
  };
  const back = mk('Lobby', () => { void setRoom('lobby'); }); back.hidden = true;
  mk('Read as text', () => { dispose(); opts?.onClose(); });
  const ray = new THREE.Raycaster(); const floorPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); let goal = new THREE.Vector3(2.2, 0, 3.2);
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.userData.part);
    if (hit) { const p = hit.object.userData.part; show(p.n, p.t, p.go); return; }
    card.style.visibility = 'hidden'; const q = new THREE.Vector3();
    if (ray.ray.intersectPlane(floorPl, q)) { q.x = Math.max(-4.2, Math.min(4.4, q.x)); q.z = Math.max(-3, Math.min(3.6, q.z)); goal = q; ring.position.set(q.x, .05, q.z); }
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now();
  const frame = () => {
    if (!host.isConnected) { dispose(); return; }
    const n = performance.now(), dt = Math.min((n - last) / 1000, .1); last = n;
    const d = goal.clone().sub(av.position); d.y = 0; const l = d.length();
    if (l > .05) { if (still) av.position.copy(goal).setY(0); else { d.multiplyScalar(Math.min(l, 3 * dt) / l); av.position.add(d); av.rotation.y = Math.atan2(d.x, d.z); body.position.y = Math.abs(Math.sin(n / 110)) * .06; } } else body.position.y = 0;
    if (!still) ring.rotation.z += dt; renderer.render(scene, cam);
    for (const t of tags) { const v = t.v.clone().project(cam); t.d.style.left = `${(v.x + 1) / 2 * W()}px`; t.d.style.top = `${(1 - v.y) / 2 * H()}px`; }
    (window as unknown as { __roomReady?: boolean }).__roomReady = true;
  };
  renderer.setAnimationLoop(frame);
  ro = new ResizeObserver(fit); ro.observe(host);
  await setRoom(first);
  return { show, dispose, setRoom };
  } catch (e) { dispose(); throw e; }
}
