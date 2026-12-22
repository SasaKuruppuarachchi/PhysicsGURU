/**
 * A detailed theory animation (D78): the theory intro's own 3D scene, told slowly for a student
 * who has not met the topic. It has parts of a few steps each; a step is one or two sentences, a
 * stretch of the intro's story time shown slowly, and the words that hang in the scene meanwhile.
 * It stops at the end of every part until the student goes on. The player is
 * src/ui/StudyPlayer.tsx; the words are `study.*` in the experiment's bundle, by position:
 * `study.2.title`, `study.2.1` (part 2, step 1), `study.2.q`, `study.2.a1`…, `study.2.why`.
 */
import type { ComponentType } from 'react';
import type { CameraPreset } from '../apparatus/cameraPresets';
import type { LabelSpec, Theory } from './theory';
import type { ExpTranslator } from './lab';
import type { Hit } from '../sound/synth';

/** Own words in the scene; `at`, `off`, `text` and `grow` get the intro's story time. */
export type StudyTag = Omit<LabelSpec, 'from' | 'to' | 'words' | 'focus' | 'settle'>;

/** A view of the scene, as a scene's camera preset; `l`: other framing in landscape. */
export type StudyView = CameraPreset & { l?: Partial<CameraPreset> };

export const view = (
  target: [number, number, number],
  dir: [number, number, number],
  w: number,
  h: number,
  l?: Partial<CameraPreset>,
): StudyView => ({ target, dir, fit: { w, h }, ...(l ? { l } : {}) });

export interface StudyStep {
  /** story time of the intro: the scene runs from … to while this step is shown, s */
  scene: readonly [number, number];
  /** ids of the intro's labels, or of the study's own tags, shown in this step */
  tags?: readonly string[];
  /** the relation so far (markup of src/ui/Eq.tsx); stays until the next one in the part ('' = none) */
  eq?: string;
  /** heard as the step begins; a new part of the relation has its own sound anyway */
  sound?: Hit;
  /** nothing of the intro's background is heard: the step shows something else */
  quiet?: boolean;
  /** another view than the intro has at this moment */
  cam?: StudyView;
}

export interface StudyPart {
  steps: readonly StudyStep[];
  /** a question at the end: which answer (from 1) is right, of how many */
  check?: { right: number; of: 2 | 3 };
}

/** The time given to the student's `Extra` parts: story time, and where the lesson is. */
export interface StudyClock {
  t: number;
  part: number;
  step: number;
  /** 0 … 1 through the step */
  u: number;
}

export interface Study {
  /** registry id of the practical, e.g. 'exp26', 'exp21i' */
  id: string;
  film: Theory;
  fov: number;
  /** 'study' or, where two practicals share a bundle, 'study.i' / 'study.ii' */
  prefix: string;
  parts: readonly StudyPart[];
  /** numbers in the words, worked out from the film's own physics */
  vars?: Record<string, string | number>;
  /** own tags; `et` is the experiment's translator */
  tags?: (et: (key: string) => string) => StudyTag[];
  /** more 3D over the intro's scene */
  Extra?: ComponentType<{ clock: StudyClock; lite: boolean }>;
  useExpT: () => ExpTranslator['t'];
}

/** A slow reader's pace, and a moment to look at the scene, s. */
const WORDS_PER_S = 1.9;
const LOOK = 1.5;
export const MIN_STEP = 4.5;

export const wordCount = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export interface PlannedStep extends StudyStep {
  part: number;
  /** index in the part */
  step: number;
  say: string;
  relation: string | undefined;
  at: number;
  end: number;
  /** last step of its part */
  last: boolean;
  /** the scene jumps here: a short dip to black instead of a flight */
  cut: boolean;
}

/** All steps one after another on the lesson's own time, as long as their words need. */
export function planStudy(
  s: Study,
  et: (key: string, vars?: Record<string, string | number>) => string,
): PlannedStep[] {
  const out: PlannedStep[] = [];
  let at = 0;
  s.parts.forEach((p, part) => {
    let relation: string | undefined;
    p.steps.forEach((x, step) => {
      const say = et(`${s.prefix}.${part + 1}.${step + 1}`, s.vars);
      const words = wordCount(say) + (x.eq ? 5 : 0);
      const sec = Math.max(MIN_STEP, words / WORDS_PER_S + LOOK);
      const before = out[out.length - 1];
      relation = x.eq ?? relation;
      out.push({
        ...x,
        part,
        step,
        say,
        relation,
        at,
        end: at + sec,
        last: step === p.steps.length - 1,
        cut: !before || Math.abs(before.scene[1] - x.scene[0]) > 0.35,
      });
      at += sec;
    });
  });
  return out;
}

export const stepAt = (plan: readonly PlannedStep[], T: number): number => {
  let i = 0;
  while (i < plan.length - 1 && T >= plan[i + 1]!.at) i++;
  return i;
};

/** The intro's story time at lesson time T: evenly through the step, still for its last second. */
export function storyTime(plan: readonly PlannedStep[], T: number): number {
  const s = plan[stepAt(plan, T)]!;
  const u = Math.min(1, Math.max(0, (T - s.at) / (s.end - s.at - 1)));
  return s.scene[0] + (s.scene[1] - s.scene[0]) * u;
}

/** The labels of the whole lesson, on its own time; one that stays over several steps is one. */
export function studyLabels(
  s: Study,
  plan: readonly PlannedStep[],
  et: (key: string, vars?: Record<string, string | number>) => string,
): LabelSpec[] {
  const own = new Map<string, StudyTag>();
  const tr = (key: string) => et(key, s.vars);
  for (const l of s.film.labels(tr)) own.set(l.id, l);
  for (const l of s.tags?.(tr) ?? []) own.set(l.id, l);
  const out: LabelSpec[] = [];
  const story = (T: number) => storyTime(plan, T);
  const open = new Map<string, LabelSpec>();
  plan.forEach((p, i) => {
    // the words of a part's last step stay while its question is asked, and go behind the dip
    const to = p.last || plan[i + 1]?.cut ? p.end + 0.3 : p.end;
    for (const id of p.tags ?? []) {
      const l = own.get(id);
      if (!l) throw new Error(`${s.id}: no label ${id}`);
      const before = open.get(id);
      if (before && before.to === p.at && !p.cut) {
        before.to = to;
        continue;
      }
      const spec: LabelSpec = {
        id: `${id}@${i}`,
        cls: l.cls,
        ...(l.leader ? { leader: true } : {}),
        node: l.node ?? (l as LabelSpec).words,
        ...(l.text ? { text: (T: number) => l.text!(story(T)) } : {}),
        ...(l.grow ? { grow: (T: number) => l.grow!(story(T)) } : {}),
        at: (T) => l.at(story(T)),
        off: (T, land) => l.off(story(T), land),
        from: p.at,
        to,
      };
      open.set(id, spec);
      out.push(spec);
    }
  });
  return out;
}
