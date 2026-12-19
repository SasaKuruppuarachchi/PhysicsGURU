/**
 * Shared materials: one instance per look, reused everywhere (fewer shader programs and state
 * changes). Lambert shading keeps fragment cost low on cheap phones; the stylised look comes from
 * the palette, not from PBR.
 */
import * as THREE from 'three';

export const COLORS = {
  bench: '#d9a066',
  benchEdge: '#b97f47',
  wall: '#e6f0ee',
  wallTrim: '#9fc9c3',
  copper: '#d98a52',
  copperDark: '#a85f30',
  steel: '#a9b4bf',
  steelDark: '#6c7884',
  black: '#2b3440',
  cork: '#b88a5a',
  water: '#5fb8e0',
  glass: '#e9f6ff',
  mercury: '#d8362f',
  screen: '#ece4d4',
  gauze: '#7d8792',
  brass: '#d1aa4a',
  rubber: '#3d4a57',
  highlight: '#ffcf4a',
  flameOuter: '#4f8dff',
  flameInner: '#a9e2ff',
  white: '#ffffff',
  wood: '#a8733f',
  ice: '#e4f6ff',
  paper: '#f4f1ea',
} as const;

const cache = new Map<string, THREE.Material>();

function get<T extends THREE.Material>(key: string, make: () => T): T {
  let m = cache.get(key) as T | undefined;
  if (!m) {
    m = make();
    cache.set(key, m);
  }
  return m;
}

export function lambert(color: string): THREE.MeshLambertMaterial {
  return get(`l:${color}`, () => new THREE.MeshLambertMaterial({ color }));
}

export function vertexColored(): THREE.MeshLambertMaterial {
  return get('vertex', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
}

export function glass(): THREE.MeshLambertMaterial {
  return get(
    'glass',
    () =>
      new THREE.MeshLambertMaterial({
        color: COLORS.glass,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
  );
}

export function water(): THREE.MeshLambertMaterial {
  return get(
    'water',
    () =>
      new THREE.MeshLambertMaterial({
        color: COLORS.water,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
  );
}

export function ghostLine(): THREE.MeshBasicMaterial {
  return get(
    'ghost',
    () =>
      new THREE.MeshBasicMaterial({
        color: COLORS.highlight,
        transparent: true,
        opacity: 0.85,
        depthTest: false,
      }),
  );
}

export function basic(color: string): THREE.MeshBasicMaterial {
  return get(`b:${color}`, () => new THREE.MeshBasicMaterial({ color }));
}

export function additive(color: string, opacity: number): THREE.MeshBasicMaterial {
  return get(
    `a:${color}:${opacity}`,
    () =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
  );
}

/** Emissive-free highlight outline material (a slightly larger back-face shell). */
export function highlightShell(): THREE.MeshBasicMaterial {
  return get(
    'hl',
    () =>
      new THREE.MeshBasicMaterial({
        color: COLORS.highlight,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.9,
      }),
  );
}
