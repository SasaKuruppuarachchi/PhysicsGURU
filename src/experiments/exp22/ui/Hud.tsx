/**
 * Over the 3D bench of sheets 22(i)/(ii), while the image is found and the rule is read. The view
 * itself is the 3D scene: here are only the frame of the second view, the eye's controls and the
 * loupes on the rule. Dragging across the view moves the student's head, like the slider.
 */
import { useRef } from 'react';
import { InsetFrame, ThroughButton } from '../../../ui/InsetFrame';
import { LoupeLines, Loupes } from '../../../ui/Loupes';
import { ScaleZoom } from '../../../ui/circuit';
import { setEyeSide } from '../actions';
import { useGame } from '../game';
import { useExpT, type Exp22Key } from '../i18n';
import { useRun } from '../run';
import { lookFrom, useLabView } from '../../../engine/labView';
import { PAIRS, markOf } from '../marks';

function EyeControls() {
  const et = useExpT();
  useRun((s) => s.ver);
  const swung = useRun((s) => s.swung);
  const side = useRun.getState().bench.state.eyeSide;
  return (
    <div className="float-controls">
      <span className="eye-mark" aria-hidden="true">
        {swung.left ? '✓' : '◀'}
      </span>
      <input
        type="range"
        className="bench-range"
        min={-1}
        max={1}
        step={0.02}
        value={side}
        data-testid="eye-side"
        aria-label={et('eye.side')}
        onChange={(e) => setEyeSide(Number(e.currentTarget.value))}
      />
      <span className="eye-mark" aria-hidden="true">
        {swung.right ? '✓' : '▶'}
      </span>
    </div>
  );
}

/** Drag anywhere on the view: the head moves with the finger. */
function LookArea() {
  const from = useRef<{ x: number; side: number } | null>(null);
  return (
    <div
      className="look-area"
      onPointerDown={(e) => {
        from.current = { x: e.clientX, side: useRun.getState().bench.state.eyeSide };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const f = from.current;
        if (!f) return;
        const w = e.currentTarget.clientWidth;
        setEyeSide(Math.max(-1, Math.min(1, f.side + ((e.clientX - f.x) / w) * 2.4)));
      }}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
    />
  );
}

export function Hud() {
  const et = useExpT();
  useRun((s) => s.ver);
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading);
  const look = useLabView((s) => s.look);
  const eye = stage === 'real' || stage === 'virtual';
  if (!eye && stage !== 'rough') return null;
  if (reading) {
    const pair = PAIRS[reading.q].filter((i) => markOf(i) !== null);
    return (
      <>
        <LoupeLines ids={pair} />
        <div className="through-hud">
          <Loupes
            of={pair.map((item) => {
              const name = et(`item.${item}` as Exp22Key);
              return {
                id: item,
                name,
                body: (
                  <ScaleZoom
                    x={markOf(item)!}
                    half={1.6}
                    label={et('scale.aria', { item: name })}
                  />
                ),
              };
            })}
          />
        </div>
      </>
    );
  }
  const close = look === 'close';
  return (
    <>
      <div className={'eye-vignette' + (close && eye ? ' on' : '')} aria-hidden="true" />
      <div className="through-hud" data-testid={eye ? 'eye-view' : 'card-view'}>
        {close ? (
          <>
            <InsetFrame label={et('look.bench')} onOpen={() => lookFrom('bench')} />
            {eye && (
              <>
                <LookArea />
                <EyeControls />
              </>
            )}
          </>
        ) : (
          <ThroughButton icon={eye ? '👁' : '🔍'} onClick={() => lookFrom('close')}>
            {et(eye ? 'look.eye' : 'look.card')}
          </ThroughButton>
        )}
      </div>
    </>
  );
}
