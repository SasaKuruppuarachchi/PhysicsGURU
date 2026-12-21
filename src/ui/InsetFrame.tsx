/**
 * The frame of the second live 3D view (src/apparatus/InsetView.tsx draws inside it): the whole
 * bench, always moving, while the main view looks through something. Tap it to go back to the
 * bench full size; `ThroughButton` goes in again.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { insetFrame } from '../apparatus/InsetView';
import './through.css';

export function InsetFrame({
  label,
  onOpen,
  corner = false,
}: {
  label: string;
  onOpen: () => void;
  /** a square at the right instead of a strip across the top */
  corner?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    insetFrame.el = ref.current;
    return () => {
      insetFrame.el = null;
    };
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      className={'inset-frame' + (corner ? ' corner' : '')}
      data-testid="inset-view"
      aria-label={label}
      title={label}
      onClick={onOpen}
    >
      <span aria-hidden="true">⤢</span>
    </button>
  );
}

export function ThroughButton({
  icon,
  children,
  onClick,
}: {
  icon: string;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" className="btn through-btn" data-testid="look-through" onClick={onClick}>
      <span aria-hidden="true">{icon}</span> {children}
    </button>
  );
}
