import { cx } from '@lib/cx';

const base =
  'relative inline-flex size-11 shrink-0 items-center justify-center rounded-field text-xl transition-[background-color,color,transform] duration-(--duration-fast) pressable:scale-90 lg:size-10';

const tones = {
  default:
    'text-text-secondary can-hover:bg-surface-strong can-hover:text-text aria-expanded:bg-surface-strong aria-expanded:text-text',
  brand:
    'text-white/80 can-hover:bg-white/10 can-hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white',
  'brand-until-desktop':
    'text-white/80 can-hover:bg-white/10 can-hover:text-white lg:text-text-secondary lg:can-hover:bg-surface-strong lg:can-hover:text-text aria-expanded:bg-white/10 lg:aria-expanded:bg-surface-strong',
};

export type ToolbarTone = keyof typeof tones;

export const toolbarButton = (tone: ToolbarTone) => cx(base, tones[tone]);
