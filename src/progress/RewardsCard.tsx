/** "My results": the streak, the free passes and how to earn more (D87). */
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { PASS_MAX, type Rewards } from './rewards';

export function RewardsCard({ r }: { r: Rewards }) {
  const t = useT();
  return (
    <section className="card rewards" data-testid="rewards">
      <p className="reward-row">
        <span data-testid="reward-streak">
          🔥 {t('reward.streak')}: <strong>{r.streak}</strong>
        </span>
        <span data-testid="reward-passes">
          🎟️ {t('reward.passes')}:{' '}
          <strong>
            {r.passes}/{PASS_MAX}
          </strong>
        </span>
      </p>
      <details>
        <summary {...enLang(t('reward.how'))}>{t('reward.how')}</summary>
        <ul>
          {(['x2', 'x3', 'pass', 'streak', 'use'] as const).map((k) => (
            <li key={k}>{t(`reward.how.${k}`)}</li>
          ))}
        </ul>
        <p className="muted">{t('reward.fair')}</p>
      </details>
    </section>
  );
}
