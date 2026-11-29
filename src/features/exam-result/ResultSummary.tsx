import { useTranslation } from 'react-i18next';
import { FLAG_ORDER, flagCount, flagLabel, flags } from '@components/exam-results/result-flags';
import type { ResultItem } from '@components/exam-results/ResultVersion';
import { Card, stagger } from '@components/ui';
import { cx } from '@lib/cx';

export function ResultSummary({ items }: { items: ResultItem[] }) {
  const { t } = useTranslation('results');
  const off = items.filter((item) => item.flag !== 'normal');
  const legend = FLAG_ORDER.map((flag) => ({
    flag,
    count: items.filter((item) => item.flag === flag).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ flag, count }) => ({ flag, text: flagCount(t, flag, count) }));

  return (
    <Card
      as="section"
      variant="plain"
      aria-label={t('summary.label')}
      className={cx(
        stagger(0),
        'flex flex-col items-stretch gap-[30px] px-5 py-5 sm:flex-row sm:items-center sm:gap-6 sm:px-[22px] sm:py-[18px]',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-text text-[0.96875rem] font-[650]">
          {off.length > 0
            ? t('summary.off', { off: off.length, count: items.length })
            : t('summary.allWithin')}
        </p>
        <p className="text-text-secondary mt-0.5 text-[0.8125rem]">
          {off.length > 0
            ? off
                .map((item) =>
                  t('summary.flagged', { name: item.name, flag: flagLabel(t, item.flag).toLowerCase() }),
                )
                .join(' · ')
            : t('summary.analyzed', { count: items.length })}
        </p>
      </div>
      <div className="flex min-w-0 flex-col items-stretch gap-2 sm:max-w-[45%] sm:items-end">
        <div
          role="img"
          aria-label={legend.map(({ text }) => text).join(', ')}
          className="flex w-full gap-[3px] sm:justify-end"
        >
          {items.map((item, index) => (
            <i
              key={`${index}-${item.name}`}
              className={cx(
                'motion-safe:animate-fade h-1.5 min-w-1 flex-1 rounded-full sm:max-w-[34px]',
                flags[item.flag].dot,
              )}
            />
          ))}
        </div>
        <div aria-hidden className="text-text-secondary flex gap-3.5 text-xs tabular-nums">
          {legend.map(({ flag, text }) => (
            <span key={flag} className="inline-flex items-center gap-[5px]">
              <i className={cx('size-2 rounded-full', flags[flag].dot)} />
              {text}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}
