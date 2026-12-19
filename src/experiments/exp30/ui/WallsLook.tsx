import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { DEW_PARAMS } from '../../../sim/dewParams';

/**
 * Compare the two walls side by side, and lean in closer (without the glass sheet, close enough
 * to breathe on the wall). Practice mode says "dull" in words once the film is plain to see, so
 * the film never rests on colour alone.
 */
export function WallsLook() {
  const et = useExpT();
  const look = useRun((s) => s.look);
  const practice = useGame((s) => s.mode === 'practice');
  const dull = useRun((s) =>
    s.hudTick >= 0 ? s.lab.visibleFilm >= 2 * DEW_PARAMS.filmVisible : false,
  );
  const set = (l: typeof look) => useRun.setState({ look: l, zoom: false, breathClock: 0 });
  return (
    <div className="stack">
      <div className="row">
        <button
          className={'btn' + (look !== 'none' ? ' active' : '')}
          data-testid="look-walls"
          aria-pressed={look !== 'none'}
          onClick={() => set(look === 'none' ? 'walls' : 'none')}
        >
          👀 {look === 'none' ? et('walls.look') : et('walls.back')}
        </button>
        {look !== 'none' && (
          <button
            className={'btn' + (look === 'close' ? ' active' : '')}
            data-testid="look-close"
            aria-pressed={look === 'close'}
            onClick={() => set(look === 'close' ? 'walls' : 'close')}
          >
            🔍 {look === 'close' ? et('walls.away') : et('walls.closer')}
          </button>
        )}
      </div>
      {look !== 'none' && practice && (
        <p className="muted" data-testid="wall-words" aria-live="polite">
          {dull ? `▒ ${et('walls.dull')}` : `✦ ${et('walls.shiny')}`}
        </p>
      )}
    </div>
  );
}
