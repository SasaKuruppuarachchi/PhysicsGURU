/**
 * What the telescope is pointed at while it is adjusted: the bright wall across the room, and the
 * window in it with a far tree and house. The same picture stands upside down in the eyepiece
 * (TelescopeView). It is beyond the collimator's end, outside the bench views.
 */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { WALL_AT, WINDOW_AT } from '../aim';

const DIST = 1.5;
const W = 1.9;
const H = 1.15;
const PX = 640;
/** height of the telescope's line of sight above the wall's lower edge, m */
const EYE = 0.52;

function picture(windowX: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = PX;
  c.height = Math.round((PX * H) / W);
  const g = c.getContext('2d')!;
  const k = PX / W;
  g.fillStyle = '#f6f1e2';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#d9cfb8';
  g.fillRect(0, c.height - 0.12 * k, c.width, 0.12 * k);
  // the window, its middle at the line of sight
  const x = windowX * k;
  const y = c.height - EYE * k;
  const w = 0.44 * k;
  const h = 0.56 * k;
  g.save();
  g.beginPath();
  g.rect(x - w / 2, y - h / 2, w, h);
  g.clip();
  g.fillStyle = '#9fd0f0';
  g.fillRect(x - w, y - h, 2 * w, 2 * h);
  g.fillStyle = '#7fae62';
  g.fillRect(x - w, y + 0.05 * k, 2 * w, h);
  const s = 0.0035 * k;
  g.fillStyle = '#e8d6b0';
  g.fillRect(x - 40 * s, y - 6 * s, 32 * s, 24 * s);
  g.fillStyle = '#b2533e';
  g.beginPath();
  g.moveTo(x - 44 * s, y - 6 * s);
  g.lineTo(x - 24 * s, y - 24 * s);
  g.lineTo(x - 4 * s, y - 6 * s);
  g.fill();
  g.fillStyle = '#6d4c33';
  g.fillRect(x + 26 * s, y - 8 * s, 7 * s, 28 * s);
  g.fillStyle = '#3f7d3a';
  for (const [dx, dy, r] of [
    [29, -20, 18],
    [17, -11, 11],
    [41, -11, 11],
  ] as const) {
    g.beginPath();
    g.arc(x + dx * s, y + dy * s, r * s, 0, 7);
    g.fill();
  }
  g.restore();
  g.strokeStyle = '#8a6a48';
  g.lineWidth = 0.03 * k;
  g.strokeRect(x - w / 2, y - h / 2, w, h);
  return c;
}

export function FarView({ axisY }: { axisY: number }) {
  const mid = ((WALL_AT + WINDOW_AT) / 2 + 180) * (Math.PI / 180);
  // from the axis, the window is this far along the wall from its middle
  const off = DIST * Math.tan(((WINDOW_AT - WALL_AT) / 2) * (Math.PI / 180));
  const mat = useMemo(() => {
    // seen from the instrument, a larger angle is further to the left
    const tex = new THREE.CanvasTexture(picture(W / 2 - off));
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex });
  }, [off]);
  useEffect(
    () => () => {
      mat.map?.dispose();
      mat.dispose();
    },
    [mat],
  );
  return (
    <mesh
      name="far-view"
      material={mat}
      position={[Math.cos(mid) * DIST, axisY + H / 2 - EYE, -Math.sin(mid) * DIST]}
      rotation={[0, mid - Math.PI / 2, 0]}
    >
      <planeGeometry args={[W, H]} />
    </mesh>
  );
}
