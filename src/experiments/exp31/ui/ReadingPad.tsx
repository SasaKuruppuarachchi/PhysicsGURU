import { ReadingEntry } from '../../../ui/ReadingEntry';
import { BalanceControls, MassReadingButton } from '../../../ui/BalanceControls';
import { useT } from '../../../i18n';
import { useRun } from '../run';
import { currentTrial, useGame, type ReadingTask } from '../game';
import { massOnPan, submitReading } from '../readings';
import { useExpT, type Exp31Key } from '../i18n';

const NAMES = { m1: 'm₁', m2: 'm₂' } as const;
const THETA = { t1: 'θ₁', t2: 'θ₂', t3: 'θ₃', t4: 'θ₄' } as const;
const SUB = '₁₂₃₄';

/** The symbol of what is being read: m₁, θ₃, D₂, d, t. */
function taskName(task: ReadingTask): string {
  switch (task.kind) {
    case 'mass':
      return NAMES[task.which];
    case 'thermo':
      return THETA[task.which];
    case 'D':
      return `D${SUB[task.i]}`;
    case 'd':
      return 'd';
    case 'time':
      return 't';
  }
}

function unitOf(task: ReadingTask): string {
  if (task.kind === 'mass') return 'g';
  if (task.kind === 'thermo') return '°C';
  if (task.kind === 'time') return 's';
  return 'mm';
}

/** Balance riders and the mass button, while the beaker is on the pan. */
export function WeighControls({ which }: { which: 'm1' | 'm2' }) {
  const riders = useRun((s) => s.riders);
  const atBalance = useRun((s) => s.beakerAt === 'balance');
  const done = useGame((s) => (which === 'm1' ? s.readings.m1 : currentTrial(s).m2));
  if (!atBalance) return null;
  return (
    <>
      <BalanceControls
        riders={riders}
        onChange={(r) => useRun.setState({ riders: r })}
        trueMassG={massOnPan()}
      />
      <MassReadingButton
        name={NAMES[which]}
        value={done ? done.value : null}
        onOpen={() => useGame.setState({ reading: { kind: 'mass', which } })}
      />
    </>
  );
}

/** The number pad for the pending reading (replaces the stage controls while open). */
export function ReadingPad({ task }: { task: ReadingTask }) {
  const et = useExpT();
  const t = useT();
  const close = () => useGame.setState({ reading: null });
  const submit = (v: number): string | null => {
    const r = submitReading(task, v);
    if (r.retry) return et((r.why ?? 'reading.checkAgain') as Exp31Key);
    const practice = useGame.getState().mode === 'practice';
    useGame.setState({
      feedback: !practice
        ? null
        : task.kind === 'd' && task.by === 'rule'
          ? // right, but the rule is the poorer instrument: say so at once (teen tester round 12)
            { key: 'd.ruleNote', tone: 'warn' }
          : r.ok
            ? { key: 'reading.ok', tone: 'ok' }
            : null,
    });
    close();
    return null;
  };
  return (
    <ReadingEntry
      label={taskName(task)}
      unit={unitOf(task)}
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={submit}
      onCancel={close}
      cancelLabel={t('common.cancel')}
    />
  );
}
