/**
 * The hints after a wrong step in practice (D87), first tried in 21(i): the third one puts the
 * student's own numbers into the relation and leaves the arithmetic to them.
 */
import { afterCheck, passesIn, pending, type HelpMap } from '../../engine/ladder';
import { angleText } from '../../ui/angle';
import { askConfirm, useGame } from './game';
import { variant } from './content';

type Part = 'count' | 'calc';

export const ladderOn = (g = useGame.getState()): boolean =>
  g.mode === 'practice' && variant() === 'i';

/** After "Check" in one of the two stages; undefined where the hints are not used. */
export function helpAfter(
  part: Part,
  steps: readonly string[],
  ok: Record<string, boolean>,
): HelpMap | undefined {
  const g = useGame.getState();
  return ladderOn(g) ? afterCheck(g[part].help ?? {}, steps, g[part].entered, ok) : g[part].help;
}

export const passesUsed = (g = useGame.getState()): number =>
  passesIn(g.count.help) + passesIn(g.calc.help);

/** Something typed but not checked: "Next" checks it first (it must not say what is right). */
export const unchecked = (part: Part, g = useGame.getState()): boolean =>
  ladderOn(g) && pending(g[part].help, g[part].entered);

/** The marks shown: only for what was checked; an answer changed since then has none yet. */
export function marksOf(
  help: HelpMap | undefined,
  entered: Record<string, number>,
): Record<string, boolean | undefined> {
  return Object.fromEntries(
    Object.entries(help ?? {}).map(([id, h]) => [id, h.last === entered[id] ? h.ok : undefined]),
  );
}

/** Asks first, then writes the right answer in; it is worth no marks. */
export async function unlock(
  part: Part,
  step: string,
  answer: number,
  how: 'marks' | 'pass',
): Promise<void> {
  if (!(await askConfirm(how === 'pass' ? 'help.surePass' : 'help.sure'))) return;
  const now = useGame.getState()[part];
  const old = now.help?.[step];
  if (!old || old.unlocked) return;
  useGame.setState({
    [part]: {
      ...now,
      entered: { ...now.entered, [step]: answer },
      help: { ...now.help, [step]: { ...old, last: answer, ok: true, note: null, unlocked: how } },
    },
    feedback: {
      key: 'help.unlocked',
      tone: 'ok',
      vars: { x: part === 'calc' ? deg(answer) : answer },
    },
  });
}

const deg = (min: number) => `${angleText(min)}′`;

/** The third hint: the relation with the student's own numbers, not worked out. */
export function ownNumbers(step: string, g = useGame.getState()): string {
  const { Q, P } = g.readings;
  const turn = (q?: number, p?: number) =>
    q === undefined || p === undefined ? '?' : `${deg(q)}${q < p ? ' + 360°' : ''} − ${deg(p)} = ?`;
  const e = g.calc.entered;
  // a hint for one step does not give another one away
  const found = (id: string) => (g.count.help?.[id]?.ok ? g.count.entered[id] : '…');
  switch (step) {
    case 't1':
      return turn(Q.v1?.value, P.v1?.value);
    case 't2':
      return turn(Q.v2?.value, P.v2?.value);
    case 'twoA':
      return `(${deg(e.t1 ?? 0)} + ${deg(e.t2 ?? 0)}) ÷ 2 = ?`;
    case 'A':
      return `${deg(e.twoA ?? 0)} ÷ 2 = ?`;
    case 'mainDiv':
      return '1° ÷ 2 = ?';
    case 'divs':
      return '10 + 10 + 10 = ?';
    case 'span':
      return `${found('divs')} − 1 = ?`;
    default:
      return `30′ − (${found('span')} × 30′) ÷ ${found('divs')} = ?`;
  }
}
