import { staggerChildren } from '@components/ui';
import { cx } from '@lib/cx';

export const authCta =
  'relative isolate overflow-hidden transition-[background-color,border-color,box-shadow,scale,translate] duration-(--duration-base) ease-out can-hover:-translate-y-0.5 can-hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_14px_28px_-12px_var(--role-strong)] before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:-z-10 before:w-2/5 before:-translate-x-[150%] before:-skew-x-12 before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent motion-safe:before:animate-sheen';

export const authFieldMotion =
  '[&_label]:transition-colors [&_label]:duration-(--duration-base) [&_label:has(+div:focus-within)]:text-role-text [&_div:has(>input:not([type=checkbox]))>span:first-child]:transition-colors [&_div:has(>input:not([type=checkbox]))>span:first-child]:duration-(--duration-base) [&_div:focus-within>span[aria-hidden]:first-child]:text-role-text [&_a]:transition-[text-underline-offset,text-decoration-color] [&_a]:duration-(--duration-base) [&_a]:can-hover:underline-offset-4';

export const authStagger = (leaving: boolean, from: number) =>
  leaving ? cx(staggerChildren('leave'), '[--stagger-step:24ms]') : staggerChildren('enter', from);
