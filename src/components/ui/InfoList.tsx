import type { ReactNode } from 'react';
import { cx } from '@lib/cx';
import { tile } from './styles';

export interface InfoItem {
  key: string;
  icon: ReactNode;
  label: string;
  labelHidden?: boolean;
  value: ReactNode;
  hint?: ReactNode;
  boxed?: boolean;
  changeKey?: string;
}

export function InfoList({ items, className }: { items: InfoItem[]; className?: string }) {
  return (
    <dl data-cascade className={cx('divide-border flex flex-col divide-y', className)}>
      {items.map(({ key, icon, label, labelHidden = false, value, hint, boxed = true, changeKey }) => (
        <div
          key={key}
          className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 py-3 first:pt-0 last:pb-0"
        >
          <dt className={cx('col-start-2 row-start-1', labelHidden ? 'sr-only' : 'text-text-muted text-xs')}>
            {label}
          </dt>
          <dd
            aria-hidden
            className={cx(
              'col-start-1 row-span-3 row-start-1',
              boxed ? tile : 'text-text-muted mt-px inline-flex shrink-0 [&_svg]:size-[18px]',
            )}
          >
            {icon}
          </dd>
          <dd
            key={`value-${changeKey ?? ''}`}
            className={cx(
              'text-text col-start-2 text-sm font-semibold break-words',
              changeKey !== undefined && 'motion-safe:animate-rise',
            )}
          >
            {value}
          </dd>
          {hint && (
            <dd
              key={`hint-${changeKey ?? ''}`}
              className={cx(
                'text-text-secondary col-start-2 text-[0.8125rem]',
                changeKey !== undefined && 'motion-safe:animate-rise motion-safe:[animation-delay:60ms]',
              )}
            >
              {hint}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
