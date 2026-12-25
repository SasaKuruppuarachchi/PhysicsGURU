/**
 * The bench of the "What if…?" tests of Experiments 22(i) and 22(ii) (D94): the practical's own
 * scene, and in front of the rule the distance from the lens to the image: usually (broken bar) and now
 * (solid bar). What it shows is `whatIf` in the run store; every place comes from src/sim.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Beams } from '../../../apparatus/FilmSet';
import { LAYER_BENCH } from '../../../apparatus/InsetView';
import { lambert } from '../../../apparatus/palette';
import { AXIS_H, LensOnHolder, benchX } from '../../../apparatus/OpticalBench';
import { useRun } from '../run';
import { Scene } from '../scene/Scene';

const CLOCK = { t: 0 };
const now = () => useRun.getState().whatIf;
const GREY = '#44546c';
const ORANGE = '#d95a08';
/** a piece of the broken bar with its gap, m, and the most of them */
const PIECE = 0.026;
const PIECES = 16;
const POST = 6;
const Y = 0.006;

/** A line from the end of a bar on the bench (at `z`) up to the axis, where the image is. */
function toAxis(out: THREE.Vector3, x: number, z: number, k: number) {
  out.set(x, Y + (AXIS_H - Y) * k, z * (1 - k));
}

/** The usual distance: a broken bar on the bench, and a broken line up to where the image was. */
function UsualBar() {
  return (
    <Beams
      clock={CLOCK}
      n={PIECES + POST}
      color={GREY}
      opacity={1}
      at={(i, _, out) => {
        const w = now();
        if (!w) return false;
        const x0 = benchX(useRun.getState().bench.state.lens);
        const x1 = benchX(w.usual);
        if (i < PIECES) {
          const n = Math.min(PIECES, Math.max(3, Math.round(Math.abs(x1 - x0) / PIECE)));
          if (i >= n) return false;
          const step = (x1 - x0) / n;
          out.w = 0.005;
          out.a.set(x0 + step * (i + 0.14), Y, 0.045);
          out.b.set(x0 + step * (i + 0.76), Y, 0.045);
          return true;
        }
        out.w = 0.002;
        toAxis(out.a, x1, 0.045, (i - PIECES) / POST);
        toAxis(out.b, x1, 0.045, (i - PIECES + 0.6) / POST);
        return true;
      }}
    />
  );
}

/** The distance now: a solid bar, and a solid line up from its end. */
function ChangedBar() {
  return (
    <Beams
      clock={CLOCK}
      n={2}
      color={ORANGE}
      opacity={1}
      at={(i, _, out) => {
        const w = now();
        if (!w || w.changed === null) return false;
        const x1 = benchX(w.changed);
        out.w = i ? 0.0028 : 0.008;
        toAxis(out.a, i ? x1 : benchX(useRun.getState().bench.state.lens), 0.06, 0);
        toAxis(out.b, x1, 0.06, i ? 1 : 0);
        return true;
      }}
    />
  );
}

/** Half a card in front of the lens, a second lens beside it, and the lens's own thickness. */
function LensExtras() {
  const { scene } = useThree();
  const card = useRef<THREE.Mesh>(null);
  const second = useRef<THREE.Group>(null);
  const paper = useMemo(() => lambert('#39424e'), []);
  // the glass, to be seen from far away on a phone
  const tinted = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        color: '#6fbfe8',
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      }),
    [],
  );
  useFrame(() => {
    const run = useRun.getState();
    const w = run.whatIf;
    const x = benchX(run.bench.state.lens);
    const lens = scene.getObjectByName('lens') as THREE.Mesh | undefined;
    if (lens && w) {
      lens.scale.x = w.thick;
      lens.material = tinted;
    }
    for (const item of w?.gone ?? []) {
      const part = scene.getObjectByName(`part:${item}`);
      if (part) part.visible = false;
    }
    const c = card.current!;
    c.visible = !!w && w.half > 0.01;
    // it comes down from above until its edge is at the middle of the lens
    if (w) c.position.set(x + 0.012, AXIS_H + 0.0175 + (1 - w.half) * 0.09, 0);
    const s = second.current!;
    s.visible = !!w && w.second > 0.01;
    if (w) s.position.set(x + 0.011, 0, (1 - w.second) * 0.16);
  });
  return (
    <>
      <mesh ref={card} material={paper} visible={false} castShadow>
        <boxGeometry args={[0.0016, 0.034, 0.066]} />
      </mesh>
      <group ref={second} visible={false}>
        <LensOnHolder kind="concave" />
      </group>
    </>
  );
}

export function WhatIfBench({ lite }: { lite: boolean }) {
  const bars = useRef<THREE.Group>(null);
  // never in front of the student's own eye
  useEffect(() => {
    bars.current?.traverse((o) => o.layers.set(LAYER_BENCH));
  }, []);
  return (
    <>
      <Scene lite={lite} />
      <group ref={bars}>
        <UsualBar />
        <ChangedBar />
      </group>
      <LensExtras />
    </>
  );
}
