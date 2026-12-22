/** The loudspeaker on a film or in the lab: the same switch as Settings → Sounds, within reach. */
import { useSettings } from '../app/settings';
import { useT } from '../i18n';
import { useEffect } from 'react';
import { hit, prepare } from './player';

export function SoundButton({ className = '' }: { className?: string }) {
  const t = useT();
  const on = useSettings((s) => s.sound);
  const set = useSettings((s) => s.set);
  useEffect(prepare, [on]);
  return (
    <button
      type="button"
      className={className}
      data-testid="sound"
      aria-pressed={on}
      aria-label={t('settings.sound')}
      title={t('settings.sound')}
      onClick={() => {
        set({ sound: !on });
        if (!on) hit('part');
      }}
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
    </button>
  );
}
