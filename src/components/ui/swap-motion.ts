import { createContext } from 'react';
import { MOTION_SHIFT } from '@lib/motion';

export const SWAP_ENTER: Keyframe[] = [
  { opacity: 0, transform: `translateY(${MOTION_SHIFT.sm}px)` },
  { opacity: 1, transform: 'none' },
];

export const swapEnter = (direction: number): Keyframe[] => [
  { opacity: 0, transform: `translateX(${direction * MOTION_SHIFT.xl}px)` },
  { opacity: 1, transform: 'none' },
];

export const swapExit = (direction: number): Keyframe[] =>
  direction === 0
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: `translateX(${-direction * MOTION_SHIFT.lg}px)` },
      ];

export const SwapHoldContext = createContext(false);

export const SwapCascadeContext = createContext(false);
