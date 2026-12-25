/**
 * The help under a wrong step in practice (D87): the hint reached, what a right answer is worth
 * now, and after the third hint the two ways on: a teacher (or the detailed film while the question
 * board is closed) and unlocking the answer.
 */
import { useLab } from '../engine/lab';
import { useLabView } from '../engine/labView';
import { canUnlock, hintAt, HINTS, worth, type StepHelp as Help } from '../engine/ladder';
import { STUDIES } from '../engine/studies';
import { useRewards } from '../progress/useRewards';
import { askOn } from '../ask/flag';
import { useAsk } from '../ask/store';
import { useAskT } from '../ask/i18n';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';

export function StepHelp(props: {
  id: string;
  help: Help;
  /** the three hints, translated */
  hints: readonly [string, string, string];
  /** every step before it is right: only then does unlocking make sense */
  ready: boolean;
  /** free passes already used in this attempt */
  passesUsed: number;
  onUnlock: (how: 'marks' | 'pass') => void;
}) {
  const { id, help, hints } = props;
  const et = useLab().useExpT();
  const k = hintAt(help);
  if (help.ok)
    return help.unlocked ? (
      <p className="step-help" data-testid={`unlocked-${id}`}>
        🔓 {et('help.noMarks')}
      </p>
    ) : null;
  return (
    <div className="step-help" data-testid={`help-${id}`} data-hint={k}>
      {help.note && (
        <p className="step-help-note">{et(`help.${help.note}`, { check: et('calc.check') })}</p>
      )}
      {k > 0 && (
        <>
          <p className="step-help-head">
            <strong {...enLang(et('help.hint'))}>💡 {et('help.hint', { k, n: HINTS })}</strong>
            <span className="muted">
              {et('help.worth', { p: Math.round(worth(help.tries) * 100) })}
            </span>
          </p>
          <p>{hints[k - 1]}</p>
        </>
      )}
      {canUnlock(help) && <WaysOn {...props} />}
    </div>
  );
}

function WaysOn({ id, help, ready, passesUsed, onUnlock }: Parameters<typeof StepHelp>[0]) {
  const lab = useLab();
  const et = lab.useExpT();
  const t = useT();
  const askT = useAskT();
  const rewards = useRewards();
  const passes = Math.max(0, (rewards?.passes ?? 0) - passesUsed);
  return (
    <div className="step-ways">
      {askOn() ? (
        <button
          className="btn"
          data-testid={`help-ask-${id}`}
          onClick={() => useAsk.setState({ sheet: true })}
        >
          💬 <span {...enLang(askT('title'))}>{askT('title')}</span>
        </button>
      ) : (
        STUDIES[lab.id] && (
          <button
            className="btn"
            data-testid={`help-film-${id}`}
            onClick={() => useLabView.setState({ studying: true })}
          >
            🎓 <span {...enLang(t('study.open'))}>{t('study.open')}</span>
          </button>
        )
      )}
      {ready ? (
        <>
          {passes > 0 && !help.unlocked && (
            <button className="btn" data-testid={`pass-${id}`} onClick={() => onUnlock('pass')}>
              🎟️ <span {...enLang(et('help.pass'))}>{et('help.pass', { n: passes })}</span>
            </button>
          )}
          <button className="btn" data-testid={`unlock-${id}`} onClick={() => onUnlock('marks')}>
            🔓 <span {...enLang(et('help.unlock'))}>{et('help.unlock')}</span>
          </button>
        </>
      ) : (
        <p className="muted">{et('help.order')}</p>
      )}
    </div>
  );
}
