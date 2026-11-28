import { createContext } from 'react';

export const SWAP_ENTER: Keyframe[] = [
  { opacity: 0, transform: 'translateY(12px) scale(0.985)' },
  { opacity: 1, transform: 'none' },
];

export const SWAP_ENTER_MS = 520;
export const SWAP_WAVE_MS = 45;

export const SwapHoldContext = createContext(false);
