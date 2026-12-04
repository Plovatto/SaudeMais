import { cx } from '@lib/cx';

export const mockSurface =
  'bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-8px_rgb(0_0_0/0.18)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-8px_rgb(0_0_0/0.18),inset_0_0_0_1px_rgb(255_255_255/0.06)]';

export const mockCard = cx('rounded-card', mockSurface);

export const mockStage =
  'bg-canvas rounded-card relative isolate overflow-hidden bg-[radial-gradient(120%_70%_at_50%_0%,var(--role-soft),transparent_70%)]';

export const featureMock = 'flex w-full max-w-[22rem] flex-col gap-2.5';

export const mockLabel = 'text-text-secondary text-[0.6875rem] font-semibold tracking-[0.04em] uppercase';

export const mockWide = {
  grid: '@min-[34rem]:grid @min-[34rem]:grid-cols-2 @min-[34rem]:content-start @min-[34rem]:gap-4 @min-[34rem]:p-6',
  full: '@min-[34rem]:col-span-2',
  hidden: '@min-[34rem]:hidden',
};
