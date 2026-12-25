/** Loads a practical's detailed theory animation and plays it (from the list or from the lab). */
import { useEffect, useState } from 'react';
import { STUDIES } from '../engine/studies';
import type { Study } from '../engine/study';
import { StudyPlayer } from './StudyPlayer';
import { CURIOUS } from '../engine/curious';

export default function StudyView(props: {
  id: string;
  onClose: () => void;
  onPractical?: () => void;
  /** the "Still curious?" page, if the practical has one */
  onCurious: () => void;
}) {
  const [study, setStudy] = useState<Study | null>(null);
  useEffect(() => {
    let live = true;
    void STUDIES[props.id]?.load().then((m) => live && setStudy(m.default));
    return () => {
      live = false;
    };
  }, [props.id]);
  if (!study) return <div className="theory study" />;
  return (
    <StudyPlayer
      study={study}
      onClose={props.onClose}
      onPractical={props.onPractical}
      onCurious={CURIOUS[props.id] && props.onCurious}
    />
  );
}
