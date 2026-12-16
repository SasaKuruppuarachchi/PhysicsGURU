import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import {
  checkLayout,
  collectPartBoxes,
  type LayoutReport,
  type LayoutRules,
  type PartBox,
} from './layoutCheck';

declare global {
  interface Window {
    /** ?debug=1: check the current 3D layout (read by the e2e layout test) */
    __pgLayout?: () => LayoutReport & { parts: PartBox[] };
  }
}

/** ?debug=1 only: publishes the layout check of the live scene on window.__pgLayout. */
export function LayoutProbe({ rules }: { rules: LayoutRules }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    window.__pgLayout = () => {
      const parts = collectPartBoxes(scene);
      return { ...checkLayout(parts, rules), parts };
    };
    return () => {
      delete window.__pgLayout;
    };
  }, [scene, rules]);
  return null;
}
