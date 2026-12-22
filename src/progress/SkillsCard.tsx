/**
 * The skills with their mastery level (D79): a four-step bar with its name, and in words how it
 * compares with the student's own earlier results. No rank, no average of others.
 */
import { useNav } from '../app/nav';
import { experimentById } from '../engine/registry';
import { useT, type CommonKey } from '../i18n';
import { enLang } from '../i18n/translator';
import { LEVELS, nextStep, rank, skillStates, type Result, type SkillState } from './levels';
import './skills.css';

function change(s: SkillState): 'first' | 'up' | 'same' | 'down' {
  if (!s.before) return 'first';
  const d = rank(s.level) - rank(s.before);
  return d > 0 ? 'up' : d < 0 ? 'down' : 'same';
}
const MARK = { first: '', up: '▲ ', same: '● ', down: '▼ ' } as const;

export function SkillsCard({
  results,
  own = false,
}: {
  results: readonly Result[];
  /** the student's own page: explains the levels and says what to do next */
  own?: boolean;
}) {
  const t = useT();
  const states = skillStates(results);
  if (!states.length) return null;
  const first = states.every((s) => !s.before);
  return (
    <section className="card skills" data-testid="skills">
      {own && (
        <>
          <h2 {...enLang(t('skills.title'))}>{t('skills.title')}</h2>
          <p className="muted">{t(first ? 'skills.first' : 'skills.why')}</p>
        </>
      )}
      <ul>
        {states.map((s) => {
          const c = change(s);
          const level = t(`level.${s.level}`);
          return (
            <li key={s.skill} data-testid={`skill-${s.skill}`} data-level={s.level}>
              <div className="skill-head">
                <span>{t(`skills.${s.skill}` as CommonKey)}</span>
                <strong {...enLang(level)}>{level}</strong>
              </div>
              <div className="skill-bar" aria-hidden="true">
                {LEVELS.map((l, i) => (
                  <i key={l} className={i <= rank(s.level) ? 'on' : ''} />
                ))}
              </div>
              {s.before && (
                <p className="muted">
                  {MARK[c]}
                  {c === 'same' ? (
                    t('skills.same')
                  ) : (
                    <span {...enLang(level)}>
                      {t(`level.${s.before}`)} → {level}
                    </span>
                  )}
                  {c === 'down' && own && (
                    <>
                      <br />
                      {t('skills.down')}
                    </>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {own && <Next results={results} />}
    </section>
  );
}

function Next({ results }: { results: readonly Result[] }) {
  const t = useT();
  const go = useNav((s) => s.go);
  const next = nextStep(results);
  if (!next) return <p>🏆 {t('skills.allDone')}</p>;
  const e = experimentById(next.exp);
  return (
    <div className="skill-next" data-testid="skill-next">
      <h3>
        → <span {...enLang(t('skills.next'))}>{t('skills.next')}</span>
        {!next.exam && <>: {t(`skills.${next.skill}` as CommonKey)}</>}
      </h3>
      <p>{t(next.exam ? 'skills.exam' : (`skills.tip.${next.skill}` as CommonKey))}</p>
      {e && (
        <button
          className="btn primary"
          data-testid="skill-go"
          onClick={() => go({ name: 'experiment', id: e.id })}
        >
          {t('skills.go', { exp: t(e.numberKey) })}
        </button>
      )}
    </div>
  );
}
