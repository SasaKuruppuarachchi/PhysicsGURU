/**
 * The sounds of practical 26 (D83). It only listens to the run and game stores, so no step knows
 * about sound: something is put down, a rider moves, the burner catches, water boils.
 */
import { bed, hit, quiet } from '../../sound/player';
import { useGame } from './game';
import { useRun, type RunState } from './run';

/** steps in which the heater stands beside what the student does: heard, but far away */
const FAR = 0.3;

function beds(r: RunState): void {
  const { stage } = useGame.getState();
  const s = r.lab.state;
  // the graph, the calculation and the questions are quiet work
  const bench = ['heat', 'transfer', 'mix'].includes(stage);
  const near = stage === 'heat' ? 1 : FAR;
  const fire = bench && s.burnerOn ? near : 0;
  bed('flame', fire);
  bed('boil', r.boilT !== null ? fire * 0.9 : 0);
  bed('pour', r.pouring && r.calorimeterAt === 'stand' ? 1 : 0);
  bed('stir', stage === 'mix' && r.running && s.t < r.stirUntil ? 1 : 0);
  bed('slide', r.pieces.where === 'falling' && r.pieces.progress < 0.9 ? 1 : 0);
}

/** Starts listening; returns the stop. */
export function listen(): () => void {
  let burning = useRun.getState().lab.state.burnerOn;
  const off = useRun.subscribe((r, p) => {
    if (r.lab !== p.lab) {
      // a new attempt or a restarted step: no sounds for what is put back
      burning = r.lab.state.burnerOn;
      return beds(r);
    }
    const placed = Object.keys(r.placed) as (keyof typeof r.placed)[];
    if (placed.some((k) => r.placed[k] && !p.placed[k])) hit('place');
    if (r.calorimeterAt !== p.calorimeterAt) hit('place', 0.7);
    if (r.riders.some((x, i) => x !== p.riders[i])) hit('clink', 0.45);
    if (r.lidOpen !== p.lidOpen) hit('clink');
    if (r.stopperOpen > 0.5 && p.stopperOpen <= 0.5) hit('cork');
    if (r.stopwatchStart !== null && p.stopwatchStart === null) hit('click');
    if (r.pieces.where === 'calorimeter' && p.pieces.where === 'falling') hit('splash');
    // the burner is a switch inside the simulation, not in the store
    const lit = r.lab.state.burnerOn;
    if (lit && !burning) hit('ignite');
    burning = lit;
    beds(r);
  });
  const offStage = useGame.subscribe((g, p) => {
    if (g.stage !== p.stage) beds(useRun.getState());
  });
  return () => {
    off();
    offStage();
    quiet();
  };
}
