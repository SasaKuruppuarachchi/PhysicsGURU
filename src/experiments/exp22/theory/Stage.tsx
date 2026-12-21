/** The optical bench of sheets 22(i)/(ii), posed from the film's time. */
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Room } from '../../../apparatus/Room';
import {
  AXIS_H,
  BackScreen,
  BenchRule,
  HangingPin,
  LensOnHolder,
  MirrorStand,
  PIN_COLORS,
  StandingPin,
  benchX,
  pinShaft,
} from '../../../apparatus/OpticalBench';
import { mergeColored } from '../../../apparatus/geometry';
import { Beams, FilmItem, FilmSet, Flow, type FilmClock } from '../../../apparatus/FilmSet';
import { SNAP_ZONES, TRAY } from '../scene/layout';
import type { Variant } from '../content';
import {
  away,
  dark,
  DURATION,
  image,
  imageOf,
  inEye,
  LENS_CM,
  MIRROR_CM,
  OPTICS,
  pinAt,
  pinIn,
  rays,
  shotOf,
} from './story';

const RAY_H = [0.02, 0.01, -0.01, -0.02];
/** out of the picture, behind the bench's back edge, until it is needed */
const WAIT = {
  search: new THREE.Vector3(-0.12, 0, -0.27),
  mirror: new THREE.Vector3(-0.46, 0, -0.27),
};
const at = (cm: number) => new THREE.Vector3(benchX(cm), 0, 0);

/** An image: a glowing see-through pin, tip on the axis, `m` times the object's size. */
function Ghost({
  color,
  clock,
  pose,
}: {
  color: string;
  clock: FilmClock;
  pose: (t: number) => { cm: number; m: number; show: number };
}) {
  const ref = useRef<THREE.Mesh>(null);
  const kit = useMemo(
    () => ({
      g: mergeColored(pinShaft(0, 0.06, true, color)),
      m: new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        fog: false,
        // the mirror's and the lens's images are seen in them, not behind them
        depthTest: false,
      }),
    }),
    [color],
  );
  useFrame(() => {
    const p = pose(clock.t);
    const o = ref.current!;
    o.visible = p.show > 0.01;
    o.position.set(benchX(p.cm), AXIS_H, 0);
    const s = Math.abs(p.m) * p.show;
    // thicker than a pin, to be seen
    o.scale.set(s * 2.2, p.m < 0 ? s : -s, s * 2.2);
  });
  return <mesh ref={ref} geometry={kit.g} material={kit.m} renderOrder={6} />;
}

export function makeStage(v: Variant) {
  const { u, f } = OPTICS[v];
  const img = imageOf(v);
  const xo = benchX(LENS_CM + u);
  const xi = benchX(img.at);
  const shotAt = shotOf(v);
  /** where the rays go on to after the lens */
  const xe = v === 'i' ? xi - 0.1 : -0.3;
  const yAfter = (h: number, x: number) => (h * (x - xi)) / (0 - xi);

  return function Stage({ lite, clock }: { lite: boolean; clock: FilmClock }) {
    const slide = useRef<THREE.Group>(null);
    const mirror = useRef<THREE.Group>(null);
    useFrame(() => {
      const t = clock.t;
      const k = pinIn(t);
      const home = away('pin', t);
      const place = (
        g: THREE.Group,
        item: 'search' | 'mirror',
        zone: THREE.Vector3,
        on: number,
      ) => {
        g.position.lerpVectors(WAIT[item], zone, on);
        if (home > 0) g.position.lerp(TRAY[item], home);
        g.position.y += 0.07 * Math.sin(Math.PI * (home > 0 ? home : on));
      };
      place(slide.current!, 'search', at(pinAt(t, v)), k);
      place(mirror.current!, 'mirror', at(MIRROR_CM), v === 'ii' ? k : 0);
    });
    return (
      <>
        <FilmSet
          clock={clock}
          lite={lite}
          duration={DURATION}
          shotAt={shotAt}
          dark={dark}
          light={{ shadow: { x: 0.8, top: 0.7, bottom: -0.5 } }}
          depth={0.5}
        />
        <Room />
        <BenchRule />
        <FilmItem clock={clock} at={at(LENS_CM)} tray={TRAY.lens} away={(t) => away('lens', t)}>
          <LensOnHolder kind={f < 0 ? 'convex' : 'concave'} />
        </FilmItem>
        <FilmItem
          clock={clock}
          at={SNAP_ZONES.screen}
          tray={TRAY.screen}
          away={(t) => away('screen', t)}
        >
          <BackScreen />
        </FilmItem>
        <FilmItem
          clock={clock}
          at={at(LENS_CM + u)}
          tray={TRAY.object}
          away={(t) => away('object', t)}
        >
          <StandingPin tip={PIN_COLORS.object} />
        </FilmItem>
        <group ref={slide}>
          {v === 'i' ? <StandingPin tip={PIN_COLORS.search} /> : <SearchOrB clock={clock} />}
        </group>
        <group ref={mirror}>
          <MirrorStand />
        </group>

        <Beams
          clock={clock}
          n={RAY_H.length * 2}
          color="#ffb52e"
          at={(i, t, out) => {
            const h = RAY_H[i % RAY_H.length]!;
            const r = rays(t);
            out.w = 0.0016 * r.shown;
            if (r.shown <= 0.01) return false;
            if (i < RAY_H.length) {
              out.a.set(xo, AXIS_H, 0);
              out.b.set(xo * (1 - r.into), AXIS_H + h * r.into, 0);
              return r.into > 0;
            }
            const x = xe * r.on;
            out.a.set(0, AXIS_H + h, 0);
            out.b.set(x, AXIS_H + yAfter(h, x), 0);
            return r.on > 0;
          }}
        />
        {v === 'ii' && (
          // traced back behind the lens: broken lines, for no light goes there
          <Beams
            clock={clock}
            n={RAY_H.length * 5}
            color="#ffe2a6"
            opacity={0.75}
            at={(i, t, out) => {
              const h = RAY_H[i % RAY_H.length]!;
              const r = rays(t);
              const j = Math.floor(i / RAY_H.length);
              const [a, b] = [j / 5, (j + 0.55) / 5];
              if (r.traced < b || r.shown <= 0.01) return false;
              out.w = 0.0011 * r.shown;
              out.a.set(xi * a, AXIS_H + yAfter(h, xi * a), 0);
              out.b.set(xi * b, AXIS_H + yAfter(h, xi * b), 0);
              return true;
            }}
          />
        )}
        <Flow
          clock={clock}
          n={12}
          kind="bead"
          color="#fff6d8"
          onTop={false}
          at={(i, t, out) => {
            const r = rays(t);
            if (r.shown < 0.99) return false;
            const h = RAY_H[i % RAY_H.length]!;
            const total = xo - xe;
            const x = xo - ((t * 0.2 + ((i * 5) % 12) / 12) % 1) * total;
            const head = r.on > 0 ? xe * r.on : xo * (1 - r.into);
            if (x < head) return false;
            out.x = x;
            out.y = AXIS_H + (x > 0 ? h * (1 - x / xo) : yAfter(h, x));
            out.z = 0;
            out.s = 0.005;
            return true;
          }}
        />
        <Ghost
          clock={clock}
          color={PIN_COLORS.object}
          pose={(t) => ({ cm: img.at, m: img.m, show: image(t, v) })}
        />
        {v === 'ii' && (
          // pin B's image behind the mirror, as far behind it as B is in front
          <Ghost
            clock={clock}
            color={PIN_COLORS.search}
            pose={(t) => ({
              cm: 2 * MIRROR_CM - pinAt(t, 'ii'),
              m: -1,
              show: pulseB(t),
            })}
          />
        )}
      </>
    );
  };
}

const pulseB = (t: number) =>
  THREE.MathUtils.smootherstep(t, 7.4, 7.8) - THREE.MathUtils.smootherstep(t, 16.8, 17.2);

/** (ii) in the tray the search pin stands on its foot; on the bench it hangs in the clamp as B. */
function SearchOrB({ clock }: { clock: FilmClock }) {
  const standing = useRef<THREE.Group>(null);
  const hanging = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.t;
    standing.current!.visible = t < 7.2 || t > 17.5;
    hanging.current!.visible = t >= 7.2 && t <= 17.5 && !inEye(t);
  });
  return (
    <>
      <group ref={standing}>
        <StandingPin tip={PIN_COLORS.search} />
      </group>
      <group ref={hanging}>
        <HangingPin tip={PIN_COLORS.search} />
      </group>
    </>
  );
}
