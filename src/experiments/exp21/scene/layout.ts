/** World layout of sheets 21(i)/(ii) (metres; bench top at y = 0, +z towards the student). */
import * as THREE from 'three';
import type { LayoutRules } from '../../../apparatus/layoutCheck';
import { SPECTRO } from '../../../apparatus/Spectrometer';

export const LAYOUT = {
  spectro: new THREE.Vector3(0, 0, 0),
  /** the lamp's window just behind the slit, or aside on the bench */
  lampAtSlit: new THREE.Vector3(SPECTRO.slitX - 0.045, 0, 0),
  lampAside: new THREE.Vector3(-0.3, 0, 0.2),
};

export const LAYOUT_RULES: LayoutRules = {
  touching: [],
  supports: { spectro: 'bench', lamp: 'bench' },
};
