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

/** What a visitor reads: what each part is, and why it matters. Roles only, never a real host, address or port. */
const PARTS: Record<string, [what: string, why: string]> = {
  'Server racks': ['Physical machines mounted in a rack.', 'Everything in the lab ultimately runs on machines like these, so losing them is the biggest test of the layers above.'],
  'GPU machine': ['A workstation with a graphics card.', 'It runs the model jobs that would be too slow on ordinary servers.'],
  'Network gear': ['The switch and router that tie the machines together.', 'If the network is down, healthy machines still cannot reach each other.'],
  'Cluster nodes': ['The machines of the cluster, each able to run guests.', 'Spreading guests across nodes means one machine failing does not stop the lab.'],
  'Guest machines': ['Small virtual machines, each running one service.', 'Each is declared in code, so it can be patched or rebuilt the same way every time.'],
  'Databases': ['Where the lab keeps its records.', 'This is state that code cannot recreate, so it is backed up every night.'],
  'Object storage': ['Files and archives, kept as objects.', 'Backups and large files live here instead of on the machines that make them.'],
  'GPU worker': ['A machine that runs model jobs.', 'Heavy jobs run here at night, so daytime work stays fast.'],
  'Backups': ['Copies kept away from the main machines.', 'A copy on the same machine is not a backup. These survive the loss of one.'],
  'Server rack': ['A machine that runs lab services.', 'Services run on shared machines so one fix reaches all of them.'],
  'Edge': ['Where traffic enters the lab.', 'One controlled entrance is easier to protect than many.'],
  'Edge gateways': ['The front door: every visit to the lab enters here.', 'Nothing reaches an internal service without passing through.'],
  'Login service': ['Checks who you are before it lets you in.', 'One login in front of the web tools means one place to secure and to switch off.'],
  'Build runner': ['Builds and tests each change before it ships.', 'A change is proven on a machine that is not the one it will run on.'],
  'Build artifacts': ['Finished packages ready to release.', 'The same package that passed the tests is the one that ships.'],
  'Release gate': ['Only reviewed changes pass through.', 'A write to the lab waits for a person, so a mistake cannot ship on its own.'],
  'Monitoring': ['Watches every service and checks it is up.', 'The lab says when something breaks, before a person has to notice.'],
  'Metrics': ['The numbers that show how the lab is doing.', 'Trends such as a slow disk show up here before they become an outage.'],
  'Log archive': ['Every log line, kept for searching later.', 'When something fails, the logs say what happened and when.'],
  'Alert relay': ['Sends an alert when something needs a person.', 'Only real problems reach a phone, so an alert still means something.'],
  'Change log': ['A record of every change, with who asked and why.', 'You can always answer what changed and when something went wrong.'],
  'Change requests': ['One planned change, with its scope, risk and rollback.', 'Writing the risk and the way back down before the work starts makes big changes safer.'],
  'Review desk': ['Where a change is checked before it merges.', 'A second look catches mistakes the author cannot see.'],
};
const ALIAS: Record<string, string> = { 'Metrics store': 'Metrics', 'Build artifact': 'Build artifacts', 'Guest machine': 'Guest machines', 'Cluster node': 'Cluster nodes', 'Change request': 'Change requests', 'Edge gateway': 'Edge gateways', 'GPU machine': 'GPU machine', 'Server rack': 'Server rack' };
const describe = (name: string) => PARTS[name] ?? PARTS[ALIAS[name] ?? ''] ?? PARTS[`${name}s`];
const INTRO: Record<string, string> = {
  lobby: 'Seven doors, one for each layer of the lab, from the machines at the bottom to how changes are tracked at the top. Tap a door, a label or a part to read what it is and why it matters.',
  hardware: 'The physical machines everything else stands on. If this layer fails, every layer above it fails too.',
  platform: 'The cluster and the virtual machines it runs. Each guest is declared in code, so it can be rebuilt the same way every time.',
  data: 'Databases, storage and backups. This is the one layer that cannot be rebuilt from code, so it gets the most care.',
  identity: 'The front door and the login. One checked entrance sits in front of the lab\'s web tools.',
  delivery: 'How a change gets from an idea to running: built, tested, then released. Reads run free and writes wait for a tap.',
  observability: 'How the lab tells you it is healthy: monitoring, metrics, logs and alerts.',
  change: 'Every change has an ID, a reason, a risk and a way back, so you can see where it landed.',
};

export interface RoomOpts { studies: Record<string, { href: string; title: string }>; onClose: () => void }
export const DOORS: [string, string][] = [['hardware', 'Hardware'], ['platform', 'Platform'], ['data', 'Data'], ['identity', 'Identity and edge'], ['delivery', 'Delivery'], ['observability', 'Observability'], ['change', 'Change']];
const DOOR_COLOURS = ['#e0834a', '#3f5a61', '#6fa6dc', '#a99ad0', '#dca994', '#86c49b', '#c8744a'];

export async function mountRoom(host: HTMLElement, first = 'lobby', opts?: RoomOpts) {
  host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'The lab as a 3D world. Press Escape or Read as text for the page version.'); host.tabIndex = -1;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  const flowGroup = new THREE.Group(); scene.add(flowGroup); const flows: { a: THREE.Vector3; b: THREE.Vector3; dots: THREE.Mesh[] }[] = [];
  const glow = new THREE.PointLight(0xe0834a, 8, 7); glow.position.set(0, 2.2, 0); scene.add(glow);
  let seq = 0;
  const setRoom = async (id: string) => {
    if (!ROOMS[id] && id !== 'lobby') return;
    const my = ++seq;
    try { await setRoomInner(id, my); } finally { if (!dead) cv.style.opacity = '1'; }
  };
  const setRoomInner = async (id: string, my: number) => {
    if (!still) { cv.style.transition = 'opacity .16s'; cv.style.opacity = '0'; await new Promise((r) => setTimeout(r, 170)); }
    const lobby = id === 'lobby'; const r = lobby ? { label: 'Lobby', puts: [] as Put[], tags: DOORS.map(([, l], i): [string, number, number, number] => [`${i + 1}`, -3.3 + i * 1.1, 2.9, -3.6]) } : ROOMS[id]; if (!r) return;
    const objs = await Promise.all(r.puts.map(async ([n, x, z, ry, sc, name, text]) => { const o = (await model(n)).clone(); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(sc); const info = name ? [name, text ?? ''] : ROOM_PARTS[n]; if (info) o.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.userData.part = { n: info[0], t: info[1] }; }); return o; }));
    if (dead || my !== seq) return;
    flowGroup.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); const mt = m.material; (Array.isArray(mt) ? mt : [mt]).forEach((x) => x.dispose()); } });
    roomGroup.clear(); objs.forEach((o) => roomGroup.add(o));
    if (lobby) DOORS.forEach(([rid, label], i) => { const g = new THREE.Group(); const f = rb(.95, 2.5, .3, DOOR_COLOURS[i], .08); f.position.y = 1.25; const d = rb(.62, 2.1, .12, '#0a2a33', .05); d.position.set(0, 1.05, .16); g.add(f, d); g.position.set(-3.3 + i * 1.1, 0, -3.7); g.userData.door = true; g.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.userData.part = { n: `${i + 1}. ${label}`, t: `Door to the ${label} room.`, go: rid }; }); roomGroup.add(g); });
    current = id; back.hidden = lobby; fit(); lay.replaceChildren(); card.style.visibility = 'hidden';
    tags = r.tags.map(([t, x, y, z]) => {
      const d = document.createElement('div'); d.textContent = t;
      d.style.cssText = 'position:absolute;transform:translate(-50%,-50%);background:#f4f6ff;color:#0a2a33;border:2px solid #0a2a33;border-radius:20px;padding:6px 11px;white-space:nowrap;pointer-events:auto;cursor:pointer;touch-action:manipulation';
      d.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (lobby) { const i = Number(t) - 1; const [rid, label] = DOORS[i]!; show(`${i + 1}. ${label}`, INTRO[rid] ?? '', rid); walkTo(x, z + 1.5); return; }
        const dd = describe(t); show(t, dd?.[0] ?? '', undefined, dd?.[1]); walkTo(x, z);
      });
      lay.appendChild(d); return { d, v: new THREE.Vector3(x, y, z) };
    });
    flows.length = 0; flowGroup.clear();
    if (!lobby) { const pts = r.puts.map((p) => new THREE.Vector3(p[1], .14, p[2])); for (let i = 0; i < Math.min(pts.length - 1, 4); i++) { const a = pts[i]!, b = pts[i + 1]!; const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: '#e0834a', transparent: true, opacity: .45 })); flowGroup.add(line); const dots = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd9a8' })); flowGroup.add(m); return m; }); flows.push({ a, b, dots }); } }
    glow.position.set(r.puts[0] ? r.puts[0][1] : 0, 2.2, r.puts[0] ? r.puts[0][2] + 1 : -1);
    rebuildKb(id, lobby ? DOORS.map(([rid, l], i): [string, string, string | undefined] => [`${i + 1}. ${l}`, `Door to the ${l} room.`, rid]) : [...new Map(r.puts.map((p): [string, [string, string, string | undefined]] => { const info = p[5] ? [p[5], p[6] ?? ''] : ROOM_PARTS[p[0]]; return [info?.[0] ?? p[0], [info?.[0] ?? p[0], info?.[1] ?? '', undefined]]; })).values()]);
    title.textContent = lobby ? 'The lab: seven doors' : `${r.label} room`;
    show(lobby ? 'The lab' : `${r.label} room`, INTRO[id] ?? ''); goal = new THREE.Vector3(2.2, 0, 3.2); av.position.set(2.2, 0, 3.2);
    cv.style.opacity = '1';
  };
  const card = document.createElement('div'); card.setAttribute('role', 'status'); card.style.cssText = 'position:absolute;left:10px;right:10px;bottom:10px;pointer-events:auto;background:#f4f6ff;color:#0a2a33;border:3px solid #0a2a33;border-radius:14px;padding:10px 14px;font:15px/1.35 system-ui;visibility:hidden'; host.appendChild(card);
  const show = (n: string, t: string, go?: string, why?: string) => {
    card.innerHTML = ''; const b = document.createElement('strong'); b.textContent = n; card.append(b, document.createElement('br'), t);
    if (why) { const w = document.createElement('div'); w.style.cssText = 'margin-top:6px'; const wl = document.createElement('strong'); wl.textContent = 'Why it matters: '; w.append(wl, why); card.appendChild(w); }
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
    if (names.length) { const h2 = document.createElement('p'); h2.style.cssText = 'margin:8px 0 4px;font:700 14px system-ui'; h2.textContent = id === 'lobby' ? 'Doors' : 'Parts in this room'; kb.appendChild(h2); kb.append(...names.map(([n, t, go]) => kbBtn(n, () => { const d = go ? undefined : describe(n); show(n, d?.[0] ?? t, go, d?.[1]); }))); }
  };
  const back = mk('Lobby', () => { void setRoom('lobby'); }); back.hidden = true;
  mk('Read as text', () => { dispose(); opts?.onClose(); });
  const ray = new THREE.Raycaster(); const floorPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); let goal = new THREE.Vector3(2.2, 0, 3.2);
  const walkTo = (x: number, z: number) => { const q = new THREE.Vector3(Math.max(-4.2, Math.min(4.4, x)), 0, Math.max(-3, Math.min(3.6, z + 1.2))); goal = q; ring.position.set(q.x, .05, q.z); };
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.userData.part);
    if (hit) { const p = hit.object.userData.part; const d = p.go ? undefined : describe(p.n); show(p.n, d?.[0] ?? p.t, p.go, d?.[1]); walkTo(hit.point.x, hit.point.z); return; }
    card.style.visibility = 'hidden'; const q = new THREE.Vector3();
    if (ray.ray.intersectPlane(floorPl, q)) { q.x = Math.max(-4.2, Math.min(4.4, q.x)); q.z = Math.max(-3, Math.min(3.6, q.z)); goal = q; ring.position.set(q.x, .05, q.z); }
  });
  let last = performance.now();
  const frame = () => {
    if (!host.isConnected) { dispose(); return; }
    const n = performance.now(), dt = Math.min((n - last) / 1000, .1); last = n;
    const d = goal.clone().sub(av.position); d.y = 0; const l = d.length();
    if (l > .05) { if (still) av.position.copy(goal).setY(0); else { d.multiplyScalar(Math.min(l, 3 * dt) / l); av.position.add(d); av.rotation.y = Math.atan2(d.x, d.z); body.position.y = Math.abs(Math.sin(n / 110)) * .06; } } else body.position.y = 0;
    if (!still) {
      ring.rotation.z += dt; const ts = n / 1000;
      glow.intensity = 8 + Math.sin(ts * 2.2) * 3;
      for (const f of flows) f.dots.forEach((m, k) => m.position.lerpVectors(f.a, f.b, (ts * .35 + k / 3) % 1));
      roomGroup.children.forEach((o, i) => { if (o.userData.door) o.scale.y = 1 + Math.sin(ts * 2 + i) * .015; });
    }
    renderer.render(scene, cam);
    for (const t of tags) { const v = t.v.clone().project(cam); t.d.style.left = `${(v.x + 1) / 2 * W()}px`; t.d.style.top = `${(1 - v.y) / 2 * H()}px`; }
    (window as unknown as { __roomReady?: boolean }).__roomReady = true;
  };
  renderer.setAnimationLoop(frame);
  ro = new ResizeObserver(fit); ro.observe(host);
  await setRoom(first);
  return { show, dispose, setRoom };
  } catch (e) { dispose(); throw e; }
}
