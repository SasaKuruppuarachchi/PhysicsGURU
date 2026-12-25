/** The "What if…?" tests of Experiment 30 (src/ui/WhatIfShell.tsx, D94): ice until the wall dulls. */
import { createWhatIf, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  CHANGES,
  compare,
  dull,
  NORMAL,
  readyLab,
  runSetup,
  script,
  START,
  WATCH_S,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf30';
import { Scene } from '../scene/Scene';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState, type Speed } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  return {
    value: o.T2,
    found: o.RH,
    curve: {
      points: o.curve.map((p) => ({ x: p.t / 60, y: p.theta })),
      mark: { x: o.t2 / 60, y: o.T2 },
    },
  };
}

function bench(id: string): Partial<RunState> {
  const s = setup(id);
  return {
    lab: readyLab(s),
    script: script(s),
    running: false,
    speed: 1,
    camera: 'cool',
    zoom: false,
    eyeOffset: 0,
    look: 'none',
    // the glass sheet is what keeps the breath off the wall
    placed: Object.fromEntries(
      SETUP_ITEMS.map((k) => [k, k !== 'screen' || s.breathAt === null]),
    ) as Record<SetupItem, boolean>,
    thermoIn: true,
    pouring: false,
    stirUntil: -1,
    piece: null,
    autoIce: false,
    hudTick: 0,
  };
}

/** the wall is looked at this long after it shines again, in real time */
const LAST_LOOK_MS = 1500;

/** the heap of ice is looked at this long at ordinary speed, s */
const ICE_LOOK_S = 4;
/** lab time in which just-visible dew becomes easy to see, s */
const DEW_GROWS_S = 30;

const usual = outcomeOf(NORMAL);

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench,
  play: (id, end) => {
    const { breathAt, pieces } = setup(id);
    let cleared: ReturnType<typeof setTimeout> | undefined;
    let was = false;
    const stop = useRun.subscribe((r, before) => {
      if (r.hudTick === before.hudTick || cleared) return;
      const { lab } = r;
      const { waterTemp, film } = lab.state;
      const now = dull(lab);
      // near the moment itself time goes slower, and the eye goes to the wall
      const near = breathAt === null ? film > 0 : waterTemp < breathAt + 0.8;
      let speed: Speed = pieces === 1 || now ? 30 : r.hudTick < ICE_LOOK_S ? 1 : 5;
      if (breathAt !== null) speed = near ? 1 : 10;
      else if (now && !was) speed = 10;
      if (near && r.look !== 'walls') useRun.setState({ look: 'walls' });
      if (r.speed !== speed) useRun.setState({ speed });
      if ((was && !now) || r.hudTick >= WATCH_S) cleared = setTimeout(end, LAST_LOOK_MS);
      was = now;
    });
    // close to the water first: the ice melts in it
    useRun.setState({
      camera: 'ice',
      running: true,
      speed: pieces > 1 ? 1 : 5,
      stirUntil: Infinity,
    });
    return () => {
      stop();
      clearTimeout(cleared);
    };
  },
  settle: (id) => {
    // the bench as the wall turns dull, which is what the text is about: played again to there,
    // because the watched run has gone on until the wall shone
    const lab = readyLab(setup(id));
    const hands = script(setup(id));
    while (!dull(lab)) {
      hands(lab);
      lab.step();
    }
    if (setup(id).breathAt === null) for (let i = 0; i < DEW_GROWS_S / lab.dt; i++) lab.step();
    useRun.setState({ lab, running: false, speed: 1, stirUntil: -1, look: 'walls' });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: START.toFixed(1), b: usual.value.toFixed(1) },
  value: { unit: '°C', digits: 1 },
  found: { unit: '%', digits: 0 },
  graph: { x: 't / min', y: 'θ / °C', now: (r) => r.hudTick / 60 },
});
