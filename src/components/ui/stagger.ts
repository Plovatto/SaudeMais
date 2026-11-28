import { cx } from '@lib/cx';

export type StaggerVariant = 'rise' | 'row' | 'enter' | 'leave';

const entrances: Record<StaggerVariant, string> = {
  rise: 'motion-safe:animate-rise',
  row: 'motion-safe:animate-row-in',
  enter: 'motion-safe:animate-enter',
  leave: 'motion-safe:animate-leave',
};

const childEntrances: Record<StaggerVariant, string> = {
  rise: '*:motion-safe:animate-rise',
  row: '*:motion-safe:animate-row-in',
  enter: '*:motion-safe:animate-enter',
  leave: '*:motion-safe:animate-leave',
};

const delays = [
  'motion-safe:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*0)]!',
  'motion-safe:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*1)]!',
  'motion-safe:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*2)]!',
  'motion-safe:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*3)]!',
  'motion-safe:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*4)]!',
  'motion-safe:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*5)]!',
];

const childDelays = cx(
  '*:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*5)]!',
  '*:nth-1:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*0)]!',
  '*:nth-2:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*1)]!',
  '*:nth-3:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*2)]!',
  '*:nth-4:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*3)]!',
  '*:nth-5:[animation-delay:calc(var(--stagger-start,0ms)+var(--stagger-step)*4)]!',
);

const starts = [
  '',
  '[--stagger-start:calc(var(--stagger-step)*1)]',
  '[--stagger-start:calc(var(--stagger-step)*2)]',
  '[--stagger-start:calc(var(--stagger-step)*3)]',
  '[--stagger-start:calc(var(--stagger-step)*4)]',
  '[--stagger-start:calc(var(--stagger-step)*5)]',
];

const step = (index: number) => Math.min(Math.max(Math.trunc(index), 0), delays.length - 1);

export const staggerDelay = (index: number): string => delays[step(index)] ?? '';

export const stagger = (index: number, variant: StaggerVariant = 'rise'): string =>
  cx(entrances[variant], staggerDelay(index));

export const staggerChildren = (variant: StaggerVariant = 'rise', start = 0): string =>
  cx(childEntrances[variant], childDelays, starts[step(start)]);
