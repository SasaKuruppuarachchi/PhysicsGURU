import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { EyeIcon } from '../../../ui/icons';
import { CUT_PARTS, type CutPart } from './cutParts';
import { LAYOUT } from '../scene/layout';
import { HEATER } from '../../../apparatus/Heater';
import { CAL_HEIGHT } from '../../../apparatus/Calorimeter';

/** Where each eye button floats (world): beside the part, clear of the chute and the clamp. */
const ANCHORS: Record<CutPart, THREE.Vector3> = {
  heater: LAYOUT.heater.clone().add(new THREE.Vector3(-HEATER.radius - 0.045, 0.2, 0.02)),
  calorimeter: LAYOUT.calorimeterStand
    .clone()
    .add(new THREE.Vector3(0.058, CAL_HEIGHT * 0.45, 0.03)),
};

/** The buttons' DOM nodes; positioned every frame by <CutAnchors> (no React re-render). */
const els: Partial<Record<CutPart, HTMLButtonElement | null>> = {};

/** HTML eye buttons floating next to the heater / calorimeter (outside the WebGL canvas). */
export function CutButtons() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading);
  const cut = useRun((s) => s.cut);
  const parts = CUT_PARTS[stage] ?? [];
  if (reading) return null; // the thermometer close-up has the screen
  return (
    <>
      {parts.map((p) => {
        const label = et(`cut.${p}`);
        return (
          <button
            key={p}
            ref={(el) => {
              els[p] = el;
            }}
            className={'cut-eye' + (cut[p] ? ' on' : '')}
            data-testid={`cut-${p}`}
            aria-pressed={cut[p]}
            aria-label={label}
            title={label}
            {...enLang(label)}
            onClick={() => useRun.setState({ cut: { ...cut, [p]: !cut[p] } })}
          >
            <EyeIcon open={cut[p]} />
          </button>
        );
      })}
    </>
  );
}

/** Inside the Canvas: projects the anchors to screen pixels and moves the buttons there. */
export function CutAnchors() {
  const { camera, size } = useThree();
  const v = new THREE.Vector3();
  useFrame(() => {
    for (const p of Object.keys(ANCHORS) as CutPart[]) {
      const el = els[p];
      if (!el) continue;
      v.copy(ANCHORS[p]).project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const off = v.z > 1 || x < 0 || x > size.width || y < 0 || y > size.height;
      el.style.visibility = off ? 'hidden' : 'visible';
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  });
  return null;
}
