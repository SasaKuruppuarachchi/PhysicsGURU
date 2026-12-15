import { useMemo } from 'react';
import * as THREE from 'three';
import { COLORS, vertexColored } from './palette';
import { mergeColored, rodBetween, type ColoredPart } from './geometry';

/**
 * Bench, back wall, shelf with bottles and a wall chart — all static, merged into ONE mesh with
 * vertex colours (one draw call). Background props may later be replaced by glTF.
 */
export function Room() {
  const geom = useMemo(() => {
    const parts: ColoredPart[] = [
      {
        geometry: new THREE.BoxGeometry(1.6, 0.04, 0.75),
        color: COLORS.bench,
        position: [0, -0.02, 0.02],
      },
      {
        geometry: new THREE.BoxGeometry(1.6, 0.012, 0.75),
        color: COLORS.benchEdge,
        position: [0, -0.046, 0.02],
      },
      {
        geometry: new THREE.BoxGeometry(1.6, 0.5, 0.02),
        color: COLORS.benchEdge,
        position: [0, -0.3, 0.39],
      },
      { geometry: new THREE.PlaneGeometry(4, 2.5), color: COLORS.wall, position: [0, 0.6, -0.36] },
      {
        geometry: new THREE.BoxGeometry(4, 0.05, 0.01),
        color: COLORS.wallTrim,
        position: [0, 0.03, -0.355],
      },
      // shelf
      {
        geometry: new THREE.BoxGeometry(0.9, 0.018, 0.12),
        color: COLORS.benchEdge,
        position: [-0.2, 0.62, -0.3],
      },
      rodBetween([-0.6, 0.61, -0.355], [-0.6, 0.55, -0.26], 0.006, COLORS.steelDark),
      rodBetween([0.2, 0.61, -0.355], [0.2, 0.55, -0.26], 0.006, COLORS.steelDark),
    ];
    // bottles and flasks on the shelf
    const bottleColors = [
      '#7cc6a4',
      '#f2a541',
      '#e4572e',
      '#6c9bd2',
      '#b388c9',
      '#f6d55c',
      '#7cc6a4',
    ];
    bottleColors.forEach((c, i) => {
      const x = -0.58 + i * 0.12;
      const h = 0.07 + ((i * 37) % 5) * 0.012;
      if (i % 3 === 1) {
        parts.push({
          geometry: new THREE.ConeGeometry(0.035, h, 12),
          color: c,
          position: [x, 0.629 + h / 2, -0.3],
        });
        parts.push({
          geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8),
          color: COLORS.glass,
          position: [x, 0.629 + h + 0.015, -0.3],
        });
      } else {
        parts.push({
          geometry: new THREE.CylinderGeometry(0.025, 0.025, h, 12),
          color: c,
          position: [x, 0.629 + h / 2, -0.3],
        });
        parts.push({
          geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.018, 8),
          color: COLORS.black,
          position: [x, 0.629 + h + 0.009, -0.3],
        });
      }
    });
    // wall chart: a periodic-table-like grid of tiles (no text)
    const chartColors = ['#f6d55c', '#7cc6a4', '#6c9bd2', '#f2a541', '#e4572e', '#b388c9'];
    parts.push({
      geometry: new THREE.BoxGeometry(0.46, 0.3, 0.004),
      color: '#ffffff',
      position: [0.48, 0.55, -0.355],
    });
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 10; c++) {
        if (r === 0 && c > 0 && c < 9) continue;
        if (r < 3 && c > 1 && c < 6) continue;
        parts.push({
          geometry: new THREE.BoxGeometry(0.036, 0.036, 0.003),
          color: chartColors[(r * 3 + c) % chartColors.length]!,
          position: [0.28 + c * 0.044, 0.67 - r * 0.044, -0.351],
        });
      }
    return mergeColored(parts);
  }, []);
  return <mesh geometry={geom} material={vertexColored()} receiveShadow />;
}

/** Retort stand with a clamp holding the calorimeter thermometer. Origin = base centre. */
export function ClampStand({ armLength, clampY }: { armLength: number; clampY: number }) {
  const geom = useMemo(
    () =>
      mergeColored([
        {
          geometry: new THREE.BoxGeometry(0.09, 0.01, 0.13),
          color: COLORS.black,
          position: [0, 0.005, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.5, 8),
          color: COLORS.steel,
          position: [0, 0.25, -0.04],
        },
        {
          geometry: new THREE.BoxGeometry(armLength, 0.008, 0.008),
          color: COLORS.steelDark,
          position: [-armLength / 2, clampY, -0.04],
        },
        {
          geometry: new THREE.BoxGeometry(0.016, 0.016, 0.016),
          color: COLORS.steelDark,
          position: [0, clampY, -0.04],
        },
        {
          geometry: new THREE.BoxGeometry(0.012, 0.02, 0.04),
          color: COLORS.rubber,
          position: [-armLength, clampY, -0.02],
        },
      ]),
    [armLength, clampY],
  );
  return <mesh geometry={geom} material={vertexColored()} castShadow />;
}
