// The brain: one group per region, so the tour can light one up. Front is -x, up is +y, the viewer stands at +z.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PARTS } from './adventure-data.ts';

export interface Region {
  mats: THREE.MeshStandardMaterial[];
  /** Where the region's number sits and where its wire starts. */
  at: THREE.Vector3;
  /** True when the region is inside the brain, so the outer lobes turn see-through to show it. */
  inside: boolean;
}

const HALF = new THREE.Vector3(3.5, 2.35, 1.7);
/** Folds in the surface: waves bent by other waves. */
const fold = (x: number, y: number, z: number) => Math.abs(Math.sin(x * 2.7 + Math.sin(y * 3.1 + z * 2.3) * 1.7) * Math.sin(y * 2.9 + Math.sin(x * 2.2) * 1.5 + z * 1.9));

/** Which outer lobe a point on the surface belongs to. */
function lobeAt(x: number, y: number): 'prefrontal' | 'cortex' | 'hippocampus' | 'occipital' {
  if (x > 2.05 - y * .2) return 'occipital';
  if (y < -.45 - x * .06 && x > -1.7) return 'hippocampus';
  return x < -.55 - y * .45 ? 'prefrontal' : 'cortex';
}

export function buildBrain(): { group: THREE.Group; regions: Record<string, Region> } {
  const group = new THREE.Group();
  const regions: Record<string, Region> = {};
  const region = (id: string, at: [number, number, number], inside = false) => (regions[id] = { mats: [], at: new THREE.Vector3(...at), inside });
  const colour = (id: string) => PARTS.find((p) => p.id === id)!.colour;
  const mat = (id: string) => { const m = new THREE.MeshStandardMaterial({ color: colour(id), roughness: .62 }); regions[id]!.mats.push(m); return m; };
  const add = (geo: THREE.BufferGeometry, id: string) => { const m = new THREE.Mesh(geo, mat(id)); m.userData.part = id; group.add(m); return m; };

  region('prefrontal', [-2.7, .6, 1.5]); region('cortex', [.3, 1.9, 1.5]); region('occipital', [2.8, .4, 1.4]); region('hippocampus', [-.2, -1.25, 1.55]);
  region('thalamus', [.15, -.2, 1.5], true); region('callosum', [-.2, .8, 1.5], true); region('cerebellum', [2.35, -1.85, 1.2]);

  // Two hemispheres: a folded ellipsoid each, cut into lobes by where each face sits.
  for (const side of [-1, 1]) {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 40); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position!; const v = new THREE.Vector3(), out = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const z = v.z * side < 0 ? v.z * .28 : v.z; // the inner face is nearly flat
      out.set(v.x * HALF.x, v.y * HALF.y * (v.y < 0 ? .78 : 1), z * HALF.z + side * .62);
      const k = fold(out.x, out.y, out.z * 1.25) * .34 - .17;
      out.addScaledVector(v, k);
      p.setXYZ(i, out.x, out.y, out.z);
    }
    g.computeVertexNormals();
    const index = g.index!; const faces: Record<string, number[]> = {};
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
      const id = lobeAt((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getY(a) + p.getY(b) + p.getY(c)) / 3);
      (faces[id] ??= []).push(a, b, c);
    }
    for (const [id, list] of Object.entries(faces)) { const part = new THREE.BufferGeometry(); part.setAttribute('position', p); part.setAttribute('normal', g.attributes.normal!); part.setIndex(list); add(part, id); }
  }

  // Cerebellum: tight ridges, tucked under the back. Stem below it, not part of the tour.
  const cg = new THREE.SphereGeometry(1, 72, 72); const cp = cg.attributes.position!;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i); const k = 1 + .06 * Math.sin(y * 24 + Math.sin(x * 3)); cp.setXYZ(i, x * 1.35 * k + 2.2, y * .82 * k - 1.75, z * 1.5 * k); }
  cg.computeVertexNormals(); add(cg, 'cerebellum');
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.42, .28, 1.9, 20), new THREE.MeshStandardMaterial({ color: '#b4cdd2', roughness: .6 }));
  stem.position.set(.85, -2.1, 0); stem.rotation.z = .25; group.add(stem);

  // Inside: the arch that joins the two halves, and the relay under it.
  const arch = new THREE.CatmullRomCurve3([[-1.7, .1], [-1.2, .75], [0, 1], [1.2, .75], [1.6, .2]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  add(new THREE.TubeGeometry(arch, 48, .24, 14), 'callosum');
  add(new THREE.SphereGeometry(.55, 32, 24), 'thalamus').position.set(.1, -.15, 0);

  return { group, regions };
}
