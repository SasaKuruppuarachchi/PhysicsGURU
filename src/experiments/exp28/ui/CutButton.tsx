import * as THREE from 'three';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { EyeIcon } from '../../../ui/icons';
import { LAYOUT } from '../scene/layout';
import { CAL_HEIGHT } from '../../../apparatus/Calorimeter';
import { useScreenAnchors, type AnchorElements } from '../../../apparatus/screenAnchors';
import { CUT_STAGES } from '../content';

/** Beside the calorimeter, on the side away from the clamp and the balance. */
const ANCHORS = {
  calorimeter: LAYOUT.calorimeter.clone().add(new THREE.Vector3(-0.068, CAL_HEIGHT * 0.45, 0.03)),
};

const els: AnchorElements<'calorimeter'> = {};

/** HTML eye button floating next to the calorimeter (outside the WebGL canvas). */
export function CutButton() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading);
  const on = useRun((s) => s.cut.calorimeter);
  if (reading || !CUT_STAGES.includes(stage)) return null;
  const label = et('cut.calorimeter');
  return (
    <button
      ref={(el) => {
        els.calorimeter = el;
      }}
      className={'cut-eye' + (on ? ' on' : '')}
      data-testid="cut-calorimeter"
      aria-pressed={on}
      aria-label={label}
      title={label}
      {...enLang(label)}
      onClick={() => useRun.setState({ cut: { calorimeter: !on } })}
    >
      <EyeIcon open={on} />
    </button>
  );
}

/** Inside the Canvas: moves the button to its anchor's screen position. */
export function CutAnchors() {
  useScreenAnchors(ANCHORS, els);
  return null;
}
