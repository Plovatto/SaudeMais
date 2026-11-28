import { createContext } from 'react';
import { MOTION_SHIFT } from '@lib/motion';

export const SWAP_ENTER: Keyframe[] = [
  { opacity: 0, transform: `translateY(${MOTION_SHIFT.sm}px)` },
  { opacity: 1, transform: 'none' },
];

export const SwapHoldContext = createContext(false);
