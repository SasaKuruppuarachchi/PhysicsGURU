/**
 * Magnified scales that grow out of the place they magnify: each loupe is an HTML card joined by
 * a line to its mark on the 3D scale (`LoupeAnchors` in the scene moves the lines every frame).
 */
import { useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface Item {
  card: HTMLElement | null;
  line: SVGLineElement | null;
  ring: SVGCircleElement | null;
}
const items: Record<string, Item> = {};
const slot = (id: string) => (items[id] ??= { card: null, line: null, ring: null });

export function Loupes({ of }: { of: { id: string; name?: string; body: ReactNode }[] }) {
  return (
    <div className="loupes" data-testid="read-zooms">
      {of.map((o) => (
        <div
          key={o.id}
          className="loupe"
          ref={(e) => {
            slot(o.id).card = e;
          }}
        >
          {o.name && <span className="loupe-name">{o.name}</span>}
          {o.body}
        </div>
      ))}
    </div>
  );
}

/** px the open loupes take above the panel (0: none), for the view behind them. */
export function loupesHeight(): number {
  let h = 0;
  for (const it of Object.values(items)) h = Math.max(h, it.card?.offsetHeight ?? 0);
  return h > 0 ? h + 8 : 0;
}

/** The lines, over the whole canvas (a sibling of the HUD). */
export function LoupeLines({ ids }: { ids: string[] }) {
  return (
    <svg className="loupe-lines" aria-hidden="true">
      {ids.map((id) => (
        <g key={id}>
          <line
            ref={(e) => {
              slot(id).line = e;
            }}
            stroke="#1e2a3a"
            strokeWidth={2}
          />
          <circle
            ref={(e) => {
              slot(id).ring = e;
            }}
            r={9}
            fill="none"
            stroke="#d8362f"
            strokeWidth={3}
          />
        </g>
      ))}
    </svg>
  );
}

/** In the scene: `at(id)` gives the point a loupe magnifies. */
export function LoupeAnchors({ at }: { at: (id: string, out: THREE.Vector3) => boolean }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size, gl }) => {
    const ids = Object.keys(items);
    if (ids.length === 0) return;
    const box = gl.domElement.getBoundingClientRect();
    for (const id of ids) {
      const it = items[id]!;
      if (!it.card || !it.line || !it.ring || !at(id, v)) continue;
      v.project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const c = it.card.getBoundingClientRect();
      it.ring.setAttribute('cx', String(x));
      it.ring.setAttribute('cy', String(y));
      it.line.setAttribute('x1', String(x));
      it.line.setAttribute('y1', String(y + 9));
      it.line.setAttribute('x2', String(c.left - box.left + c.width / 2));
      it.line.setAttribute('y2', String(c.top - box.top));
    }
  });
  return null;
}
