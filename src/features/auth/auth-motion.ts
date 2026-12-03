import { staggerChildren } from '@components/ui';
import { hoverRing, sheenSweep } from '@components/ui/styles';
import { cx } from '@lib/cx';

export const authCta = cx(
  sheenSweep,
  'transition-[background-color,border-color,box-shadow,scale,translate] duration-(--duration-base) ease-out can-hover:-translate-y-0.5 motion-safe:before:animate-sheen',
  hoverRing,
);

export const authFieldMotion =
  '[&_label]:transition-colors [&_label]:duration-(--duration-base) [&_label:has(+div:focus-within)]:text-role-text [&_div:has(>input:not([type=checkbox]))>span:first-child]:transition-colors [&_div:has(>input:not([type=checkbox]))>span:first-child]:duration-(--duration-base) [&_div:focus-within>span[aria-hidden]:first-child]:text-role-text [&_a]:transition-[text-underline-offset,text-decoration-color] [&_a]:duration-(--duration-base) [&_a]:can-hover:underline-offset-4';

export const authStagger = (leaving: boolean, from: number) =>
  leaving ? cx(staggerChildren('leave'), '[--stagger-step:24ms]') : staggerChildren('enter', from);
