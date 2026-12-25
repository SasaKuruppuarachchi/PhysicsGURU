/**
 * The bench of the "What if…?" tests of Experiments 21(i) and 21(ii) (D94): the practical's own
 * scene, and on it the angle that the telescope turns through: usually (broken line) and now (the
 * filled slice). What it shows is `whatIf` in the run store; every angle comes from src/sim.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Beams } from '../../../apparatus/FilmSet';
import { SPECTRO } from '../../../apparatus/Spectrometer';
import { useRun, type WhatIfShown } from '../run';
import { Scene } from '../scene/Scene';
import { Fan } from '../theory/Bench';

const RAD = Math.PI / 180;
/** the film's helpers want a clock; here everything comes from the store */
const CLOCK = { t: 0 };
const now = (): WhatIfShown | undefined => useRun.getState().whatIf;

const GREY = '#44546c';
const ORANGE = '#e0660f';
/** the usual angle: pieces of its two sides and of its arc */
const SIDE_N = 8;
const ARC_N = 22;
const ARC_R = 0.2;
const Y = SPECTRO.axisY;

const at = (out: THREE.Vector3, deg: number, r: number) =>
  out.set(Math.cos(deg * RAD) * r, Y + 0.004, -Math.sin(deg * RAD) * r);

function UsualAngle() {
  return (
    <Beams
      clock={CLOCK}
      n={2 * SIDE_N + ARC_N}
      color={GREY}
      opacity={1}
      onTop
      at={(i, _, out) => {
        const w = now();
        if (!w) return false;
        const [from, to] = w.usual;
        out.w = 0.0022;
        if (i < 2 * SIDE_N) {
          const deg = i < SIDE_N ? from : to;
          const r = 0.05 + ((ARC_R - 0.05) * (i % SIDE_N)) / SIDE_N;
          at(out.a, deg, r);
          at(out.b, deg, r + 0.01);
          return true;
        }
        const j = i - 2 * SIDE_N;
        const step = (to - from) / ARC_N;
        at(out.a, from + step * (j + 0.2), ARC_R);
        at(out.b, from + step * (j + 0.8), ARC_R);
        return true;
      }}
    />
  );
}

/** Dresses the practical's own prism, light and scale as the test needs them. */
function Dress() {
  const { scene } = useThree();
  const trough = useRef<THREE.Group>(null);
  const kit = useMemo(
    () => ({
      glass: new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.8, depthWrite: false }),
      edge: new THREE.LineBasicMaterial({ color: '#1d4f70' }),
      light: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 }),
    }),
    [],
  );
  useEffect(() => {
    const prism = scene.getObjectByName('prism') as THREE.Mesh | undefined;
    if (!prism) return;
    // its edges, to be seen against the bright table
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(prism.geometry), kit.edge);
    prism.add(edges);
    return () => {
      prism.remove(edges);
      edges.geometry.dispose();
      Object.values(kit).forEach((m) => m.dispose());
    };
  }, [scene, kit]);
  useFrame(() => {
    const w = useRun.getState().whatIf;
    if (!w) return;
    const mesh = (name: string) => scene.getObjectByName(name) as THREE.Mesh | undefined;
    const prism = mesh('prism');
    if (prism) {
      const k = Math.max(w.size, 1e-3);
      prism.scale.set(k, k, (k * Math.tan((w.A / 2) * RAD)) / Math.tan(30 * RAD));
      kit.glass.color.set(w.tint ?? '#a9dcf5');
      prism.material = kit.glass;
    }
    kit.light.color.set(w.light ?? '#ffb400');
    for (const name of ['beam-in', 'lamp-glow']) {
      const m = mesh(name);
      if (m) m.material = kit.light;
    }
    for (const i of [0, 1, 2]) {
      const m = scene.getObjectByName(`beam-${i}`)?.children[0] as THREE.Mesh | undefined;
      if (m) m.material = kit.light;
    }
    const { telescope } = useRun.getState().spectro.state;
    // the scale turns with the telescope, so it goes round the axis when its centre is off it
    mesh('scale-disc')?.position.set(
      Math.cos(telescope * RAD) * w.offCentre,
      SPECTRO.scaleY,
      -Math.sin(telescope * RAD) * w.offCentre,
    );
    const t = trough.current!;
    t.visible = w.water > 0.01;
    t.children[0]!.scale.y = Math.max(w.water, 1e-3);
  });
  return (
    <group ref={trough} position={[0, SPECTRO.tableY + 0.003, 0]} visible={false}>
      <group>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.034, 0.034, 0.04, 40]} />
          <meshLambertMaterial color="#3f9fd6" transparent opacity={0.42} depthWrite={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.023, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.046, 40, 1, true]} />
        <meshLambertMaterial
          color="#a9d4ea"
          transparent
          opacity={0.35}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export function WhatIfBench({ lite }: { lite: boolean }) {
  return (
    <>
      <Scene lite={lite} />
      <Dress />
      <UsualAngle />
      <Fan
        clock={CLOCK}
        color={ORANGE}
        angle={() => {
          const swept = now()?.swept;
          return {
            c: [0, 0],
            r0: 0.05,
            r1: 0.185,
            from: swept?.[0] ?? 0,
            to: swept?.[1] ?? 0,
            y: Y + 0.003,
            show: swept ? 0.75 : 0,
          };
        }}
      />
    </>
  );
}
