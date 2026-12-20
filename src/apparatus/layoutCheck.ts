/**
 * Layout check on the real 3D meshes, shared by every experiment.
 *
 * Owner reviews (exp26): "the bottom container is floating", "the beaker and the stopwatch
 * intersect", "the stirrer is too close to the heater outlet". Each experiment names its
 * top-level apparatus groups `part:<id>` and declares which pairs may touch (one sits on or in
 * the other) and what each part rests on; `checkLayout` then reports every other overlap and every
 * part that floats above (or sinks into) its support. Boxes are axis-aligned, so round parts
 * placed diagonally close may need a `touching` entry: give it a comment saying why.
 *
 * A part rests on its lowest point, unless some of its meshes carry `userData.base = true` (e.g.
 * the heater's body, whose side tube reaches below its base beside the tripod). Flames, steam and
 * other non-solid effects carry `userData.noCollide = true` (on a group: its whole subtree).
 */
import * as THREE from 'three';
import { OBB } from 'three/examples/jsm/math/OBB.js';
import type { GeometryPiece } from './geometry';

export type Vec3 = [number, number, number];
/** an oriented box: centre, half sizes and rotation (Matrix3 elements) */
export interface Piece {
  name: string;
  c: Vec3;
  h: Vec3;
  r: number[];
}

export interface PartBox {
  id: string;
  min: Vec3;
  max: Vec3;
  /** oriented boxes of its pieces (each mesh, or each part of a merged mesh) */
  pieces: Piece[];
  /** height of the surface it stands on: the lowest point of its base meshes (or of all) */
  rest: number;
  /** tops of its inner floors (meshes with `userData.floor`), where a part inside it may stand */
  floors?: number[];
}

export interface LayoutRules {
  /** pairs allowed to overlap (stands on, sits in, is held by) */
  touching: readonly (readonly [string, string])[];
  /**
   * what each part rests on: 'bench' (y = 0), another part id (its top, or an inner floor marked
   * `userData.floor`, e.g. a vessel's bottom), 'held' (no check), or a
   * list when it moves between supports during the experiment (it must rest on one of them)
   */
  supports: Readonly<Record<string, string | readonly string[]>>;
  /** overlap and float/sink tolerance, m (default 2 mm) */
  tolerance?: number;
}

export interface LayoutReport {
  /** undeclared overlaps, with the two pieces that meet (mesh names) */
  overlaps: { a: string; b: string; where: string }[];
  floating: { id: string; on: string; gap: number }[];
  /** parts reaching below the bench top (y < 0), e.g. a side tube pushed into the bench */
  belowBench: { id: string; depth: number }[];
  /** parts with no entry in `supports` (every part must say what holds it) */
  unsupported: string[];
}

const PREFIX = 'part:';

/**
 * World boxes of every visible part: a group named `part:<id>` or with `userData.part = '<id>'`
 * (from its visible meshes, not sprites; a part nested inside another is measured on its own).
 */
export function collectPartBoxes(root: THREE.Object3D): PartBox[] {
  root.updateWorldMatrix(true, true);
  const out: PartBox[] = [];
  const tmp = new THREE.Box3();
  const v = new THREE.Vector3();
  const obb = new OBB();
  const local = new THREE.Box3();
  const pm = new THREE.Matrix4();
  const partId = (o: THREE.Object3D): string | null =>
    typeof o.userData.part === 'string'
      ? o.userData.part
      : o.name.startsWith(PREFIX)
        ? o.name.slice(PREFIX.length)
        : null;
  const measure = (id: string, o: THREE.Object3D) => {
    const box = new THREE.Box3();
    let rest = Infinity;
    const floors: number[] = [];
    const pieces: Piece[] = [];
    // this part's visible meshes; a nested part (e.g. a balance pan) is measured on its own
    const visit = (m: THREE.Object3D) => {
      if (!m.visible || m.userData.noCollide) return; // hidden, or not solid (flame, steam)
      if (m !== o && partId(m)) return measure(partId(m)!, m);
      if (m instanceof THREE.Mesh && !(m instanceof THREE.InstancedMesh)) {
        // exact world bounds from the vertices (a rotated local box would overstate tilted parts)
        const pos = (m.geometry as THREE.BufferGeometry).getAttribute('position');
        if (pos) {
          tmp.makeEmpty();
          for (let i = 0; i < pos.count; i++)
            tmp.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
          box.union(tmp);
          if (m.userData.base) rest = Math.min(rest, tmp.min.y);
          if (m.userData.floor) floors.push(tmp.max.y);
          const g = m.geometry as THREE.BufferGeometry;
          if (!g.boundingBox) g.computeBoundingBox();
          const parts: GeometryPiece[] = g.userData.pieces ?? [
            {
              min: g.boundingBox!.min.toArray(),
              max: g.boundingBox!.max.toArray(),
              matrix: pm.identity().elements.slice(),
            },
          ];
          parts.forEach((gp, i) => {
            local.min.fromArray(gp.min);
            local.max.fromArray(gp.max);
            obb.fromBox3(local).applyMatrix4(pm.fromArray(gp.matrix).premultiply(m.matrixWorld));
            pieces.push({
              name: (m.name || m.parent?.name || 'mesh') + (parts.length > 1 ? `#${i}` : ''),
              c: obb.center.toArray(),
              h: obb.halfSize.toArray(),
              r: obb.rotation.elements.slice(),
            });
          });
        }
      }
      m.children.forEach(visit);
    };
    o.children.forEach(visit);
    if (!box.isEmpty())
      out.push({
        id,
        min: box.min.toArray(),
        max: box.max.toArray(),
        pieces,
        rest: Number.isFinite(rest) ? rest : box.min.y,
        floors,
      });
  };
  const find = (o: THREE.Object3D) => {
    if (!o.visible) return;
    const id = partId(o);
    if (id) return measure(id, o);
    o.children.forEach(find);
  };
  find(root);
  return out;
}

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** quick reject: the parts' world boxes (shrunk by tol) do not meet */
function boxesMeet(p: PartBox, q: PartBox, tol: number): boolean {
  return [0, 1, 2].every(
    (k) => Math.min(p.max[k]!, q.max[k]!) - Math.max(p.min[k]!, q.min[k]!) > 2 * tol,
  );
}

function findHit(a: { q: Piece; o: OBB }[], b: { q: Piece; o: OBB }[]): string | null {
  for (const x of a)
    for (const y of b) if (x.o.intersectsOBB(y.o)) return `${x.q.name} × ${y.q.name}`;
  return null;
}

/** Pure: report overlaps that are not declared and parts that do not rest on their support. */
export function checkLayout(parts: readonly PartBox[], rules: LayoutRules): LayoutReport {
  const tol = rules.tolerance ?? 0.002;
  const allowed = new Set(rules.touching.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const overlaps: LayoutReport['overlaps'] = [];
  // each piece shrunk by the tolerance on every side: touching within it is not an overlap
  const toObb = (p: Piece) =>
    new OBB(
      new THREE.Vector3(...p.c),
      new THREE.Vector3(...p.h.map((x) => Math.max(0, x - tol))),
      new THREE.Matrix3().fromArray(p.r),
    );
  const obbs = new Map(parts.map((p) => [p.id, p.pieces.map((q) => ({ q, o: toObb(q) }))]));
  for (let i = 0; i < parts.length; i++)
    for (let j = i + 1; j < parts.length; j++) {
      const p = parts[i]!;
      const q = parts[j]!;
      if (allowed.has(`${p.id}|${q.id}`)) continue;
      if (!boxesMeet(p, q, tol)) continue;
      const hit = findHit(obbs.get(p.id)!, obbs.get(q.id)!);
      if (hit) overlaps.push({ a: p.id, b: q.id, where: hit });
    }
  const byId = new Map(parts.map((p) => [p.id, p]));
  const floating: LayoutReport['floating'] = [];
  const unsupported: string[] = [];
  const belowBench = parts
    .filter((p) => p.min[1] < -tol)
    .map((p) => ({ id: p.id, depth: r4(-p.min[1]) }));
  for (const p of parts) {
    const rule = rules.supports[p.id];
    if (rule === undefined) {
      unsupported.push(p.id);
      continue;
    }
    const options = typeof rule === 'string' ? [rule] : rule;
    if (options.includes('held')) continue;
    // the support it rests on best (the smallest gap): it must sit on one of them
    let best: { on: string; gap: number } | null = null;
    for (const on of options) {
      const q = byId.get(on);
      const tops = on === 'bench' ? [0] : q ? [q.max[1], ...(q.floors ?? [])] : [];
      // no tops: that support is not in the scene now
      for (const top of tops) {
        const gap = p.rest - top;
        if (!best || Math.abs(gap) < Math.abs(best.gap)) best = { on, gap };
      }
    }
    if (best && Math.abs(best.gap) > tol)
      floating.push({ id: p.id, on: best.on, gap: r4(best.gap) });
  }
  return { overlaps, floating, belowBench, unsupported };
}
