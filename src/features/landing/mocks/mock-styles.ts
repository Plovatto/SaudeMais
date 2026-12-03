import { cx } from '@lib/cx';

export const mockSurface =
  'bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-8px_rgb(0_0_0/0.18)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-8px_rgb(0_0_0/0.18),inset_0_0_0_1px_rgb(255_255_255/0.06)]';

export const mockCard = cx('rounded-card', mockSurface);

export const mockLabel = 'text-text-secondary text-[0.6875rem] font-semibold tracking-[0.04em] uppercase';
