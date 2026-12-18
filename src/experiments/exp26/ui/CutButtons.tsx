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
import { useScreenAnchors, type AnchorElements } from '../../../apparatus/screenAnchors';

/** Where each eye button floats (world): beside the part, clear of the chute and the clamp. */
const ANCHORS: Record<CutPart, THREE.Vector3> = {
  heater: LAYOUT.heater.clone().add(new THREE.Vector3(-HEATER.radius - 0.045, 0.2, 0.02)),
  calorimeter: LAYOUT.calorimeterStand
    .clone()
    .add(new THREE.Vector3(0.058, CAL_HEIGHT * 0.45, 0.03)),
};

/** The buttons' DOM nodes; positioned every frame by <CutAnchors> (no React re-render). */
const els: AnchorElements<CutPart> = {};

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

/** Inside the Canvas: moves the buttons to their anchors' screen positions. */
export function CutAnchors() {
  useScreenAnchors(ANCHORS, els);
  return null;
}
