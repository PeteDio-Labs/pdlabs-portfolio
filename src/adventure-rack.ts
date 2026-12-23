// The rack under the brain: a frame with a unit per part. It is turned a little so its side and top show. Units are drawn in
// the rack's own space, centred on it, so the caller asks the rack where a point lands in the scene.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** The units top to bottom: the part that runs each, its height and how many graphics-card fans it has. */
const SLOTS: [id: string, h: number, fans: number][] = [['cortex', 1.75, 2], ['thalamus', .82, 0], ['hippocampus', .82, 0], ['callosum', .82, 0], ['cerebellum', .82, 0], ['occipital', 1.4, 1]];
const W = 5.3, D = 1.7, GAP = .09, FRONT = D / 2;

export interface Rack {
  group: THREE.Group;
  /** The faceplate material of each unit, to light the active one. */
  faces: Record<string, THREE.MeshStandardMaterial[]>;
  /** Where a unit's left or right end is in the scene, at its front. */
  end: (id: string, side: -1 | 1) => THREE.Vector3;
  /** The middle of the space under the rack, where the active unit's name goes. */
  foot: () => THREE.Vector3;
  /** Spins the fans and blinks the drive lights. */
  tick: (t: number) => void;
}

export function buildRack(x: number, top: number): Rack {
  const group = new THREE.Group();
  const faces: Rack['faces'] = {}; const heights: Record<string, number> = {};
  const fans: THREE.Group[] = []; const lamps: { m: THREE.MeshBasicMaterial; phase: number; rate: number }[] = [];
  const mat = (color: string, roughness = .5, metalness = .35) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const post = mat('#4a6b74', .3, .6), rail = mat('#7f9aa1', .3, .65), body = mat('#1b333b', .55, .4), black = mat('#06141a', .8, .1), blade = mat('#8aa4ab', .4, .5), tray = mat('#33525b', .45, .45), port = mat('#c9d6d9', .35, .6);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number, part?: string, to: THREE.Object3D = group) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); if (part) o.userData.part = part; to.add(o); return o; };
  const box = (w: number, h: number, d: number, r = .03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2));
  const lamp = (px: number, py: number, colour: string, part: string, rate = 0) => { const m = new THREE.MeshBasicMaterial({ color: colour, transparent: true }); add(new THREE.SphereGeometry(.05, 10, 8), m, px, py, FRONT + .12, part); if (rate) lamps.push({ m, phase: lamps.length * 1.7, rate }); };

  const tall = SLOTS.reduce((s, [, h]) => s + h + GAP, 0) + .24, half = tall / 2;
  let y = half - .12;
  for (const [id, h, n] of SLOTS) {
    const c = y - h / 2; y -= h + GAP; heights[id] = c;
    add(box(W, h, D, .05), body, 0, c, 0, id);
    const face = mat('#5f7f88', .42, .3); faces[id] = [face];
    add(box(W - .36, h - .08, .08), face, 0, c, FRONT + .03, id);
    // Ears bolted to the rails, with a pull handle on each.
    for (const s of [-1, 1]) {
      add(box(.18, h - .04, .12), rail, s * (W / 2 - .09), c, FRONT + .05, id);
      for (const dy of [-1, 1]) add(new THREE.CylinderGeometry(.04, .04, .05, 10), black, s * (W / 2 - .09), c + dy * (h / 2 - .14), FRONT + .12, id).rotation.x = Math.PI / 2;
      add(box(.06, h * .42, .14), post, s * (W / 2 - .3), c, FRONT + .12, id);
    }
    const left = -W / 2 + .55;
    lamp(left, c + h / 2 - .2, '#8ff0b8', id); lamp(left + .17, c + h / 2 - .2, '#ffc46b', id, 3 + fans.length);
    if (n) {
      // Graphics cards: a deep black well per card, a ring, curved blades and a hub. A grille of slots fills the rest.
      const r = Math.min(.62, h / 2 - .14);
      for (let i = 0; i < n; i++) {
        const fx = W / 2 - .55 - r - i * (r * 2 + .18);
        add(new THREE.CircleGeometry(r, 40), black, fx, c, FRONT + .08, id);
        const spin = new THREE.Group(); spin.position.set(fx, c, FRONT + .1); group.add(spin); fans.push(spin);
        for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const b = add(new THREE.CircleGeometry(r * .46, 14, 0, Math.PI * .62), blade, Math.cos(a) * r * .46, Math.sin(a) * r * .46, k * .001, id, spin); b.rotation.z = a + 1.9; }
        add(new THREE.CylinderGeometry(r * .24, r * .24, .1, 24), post, 0, 0, .04, id, spin).rotation.x = Math.PI / 2;
        add(new THREE.TorusGeometry(r, .06, 10, 48), rail, fx, c, FRONT + .14, id);
      }
      const room = W - 1.2 - n * (r * 2 + .18);
      for (let i = 0; i < Math.floor(room / .17); i++) add(box(.06, h * .5, .03), black, left + .1 + i * .17, c - .1, FRONT + .08, id);
      // The cards' outputs.
      for (let i = 0; i < 3; i++) add(box(.22, .1, .04), port, left + .2 + i * .34, c - h / 2 + .17, FRONT + .09, id);
    } else {
      // Drive trays with a latch and a light each, then two network ports.
      for (let i = 0; i < 4; i++) {
        const dx = left + .75 + i * .72;
        add(box(.64, h - .24, .09), tray, dx, c, FRONT + .08, id);
        add(box(.07, h - .38, .05), rail, dx - .23, c, FRONT + .14, id);
        for (let k = 0; k < 4; k++) add(box(.3, .035, .02), black, dx + .05, c - .16 + k * .1, FRONT + .13, id);
        lamp(dx + .23, c - h / 2 + .22, '#7ee0ff', id, 2 + ((i * 7 + fans.length * 3) % 5));
      }
      for (let i = 0; i < 2; i++) { add(box(.26, .2, .05), black, W / 2 - .95 + i * .3, c, FRONT + .09, id); add(box(.15, .05, .02), port, W / 2 - .95 + i * .3, c - .05, FRONT + .13, id); }
    }
    // A patch cable from the unit round the right rail to the back.
    const colour = ['#e0834a', '#6fa6dc', '#86c49b'][Object.keys(heights).length % 3]!;
    const path = new THREE.CatmullRomCurve3([[W / 2 - .66, c - .06, FRONT + .12], [W / 2 - .3, c - h / 2 - .06, FRONT + .48], [W / 2 + .34, c - .24, FRONT - .15], [W / 2 + .2, c - .4, -D / 2]].map((p) => new THREE.Vector3(...p as [number, number, number])));
    add(new THREE.TubeGeometry(path, 28, .035, 8), mat(colour, .5, .1), 0, 0, 0);
  }

  // The frame: four posts with mounting holes on the front pair, a top with vents, a foot with feet, and the far side panel.
  for (const s of [-1, 1]) {
    for (const z of [-D / 2 - .06, FRONT + .02]) add(box(.22, tall + .1, .16), post, s * (W / 2 + .13), 0, z);
    for (let py = -half + .15; py < half - .1; py += .2) add(box(.07, .07, .02), black, s * (W / 2 + .13), py, FRONT + .11);
  }
  add(box(W + .1, tall, .06), black, 0, 0, -D / 2 - .08);
  for (const s of [1, -1]) add(box(W + .5, .2, D + .28), post, 0, s * (half + .1), 0);
  for (let i = 0; i < 9; i++) add(box(.1, .02, D - .5), black, -1.6 + i * .4, half + .21, 0);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.14, .16, .18, 14), black, s * (W / 2 - .1), -half - .28, .4);

  group.position.set(x, top - half - .2, 0); group.rotation.set(.1, -.3, 0); group.updateMatrixWorld(true);
  const world = (px: number, py: number, pz: number) => group.localToWorld(new THREE.Vector3(px, py, pz));
  return {
    group, faces,
    end: (id, side) => world(side * (W / 2 + .24), heights[id]!, FRONT + .1),
    foot: () => world(0, -half - .75, FRONT),
    tick: (t) => { fans.forEach((f, i) => { f.rotation.z = -t * (3 + i * .4); }); for (const l of lamps) l.m.opacity = Math.sin(t * l.rate + l.phase) > -.4 ? 1 : .2; },
  };
}
