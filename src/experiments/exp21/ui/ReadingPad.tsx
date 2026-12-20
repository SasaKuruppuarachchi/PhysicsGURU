/** The number pad for a vernier reading: the main-scale mark, then the vernier division. */
import { ReadingEntry } from '../../../ui/ReadingEntry';
import { useT } from '../../../i18n';
import { useGame, type ReadingTask } from '../game';
import { useExpT, type Exp21Key } from '../i18n';
import { submitDiv, submitMain } from '../readings';

export function ReadingPad({ task }: { task: ReadingTask }) {
  const et = useExpT();
  const t = useT();
  const name = et('read.name', { v: task.v === 1 ? 'V₁' : 'V₂', pos: task.pos });
  const main = task.step === 'main';
  return (
    <div className="stack" data-testid="vernier-pad">
      <p className="muted small">
        {main ? et('read.mainHelp') : et('read.divHelp', { m: String(task.main) })}
      </p>
      <ReadingEntry
        label={main ? et('read.mainLabel', { r: name }) : et('read.divLabel', { r: name })}
        unit={main ? '°' : ''}
        submitLabel={et('reading.confirm')}
        deleteLabel={et('numpad.del')}
        invalidMsg={et('reading.invalid')}
        onSubmit={(v) => {
          const r = main ? submitMain(task, v) : submitDiv(task, v);
          if (r.retry) return et(r.retry as Exp21Key);
          if (r.next) useGame.setState({ reading: r.next });
          return null;
        }}
        onCancel={() => useGame.setState({ reading: null })}
        cancelLabel={t('common.cancel')}
      />
    </div>
  );
}
