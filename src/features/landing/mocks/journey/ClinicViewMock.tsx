import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { featureMock, mockCard, mockLabel } from '../mock-styles';

const WEEK = [
  { key: 'mon', bookings: 22 },
  { key: 'tue', bookings: 31 },
  { key: 'wed', bookings: 17 },
  { key: 'thu', bookings: 34 },
  { key: 'fri', bookings: 24 },
] as const;

const TODAY = 'fri';

const WEEK_BOOKINGS = WEEK.reduce((total, day) => total + day.bookings, 0);

const BUSIEST = Math.max(...WEEK.map((day) => day.bookings));

export function ClinicViewMock() {
  const { t } = useTranslation('landing');
  return (
    <div className={cx(featureMock, mockCard, 'gap-4 p-4')}>
      <div data-reveal className="flex flex-col gap-1">
        <span className={mockLabel}>{t('audiences.admin.week')}</span>
        <span className="text-[1.75rem] leading-none font-semibold tracking-[-0.02em] tabular-nums">
          {WEEK_BOOKINGS}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex h-16 items-end gap-2">
          {WEEK.map((day) => (
            <span
              key={day.key}
              data-reveal
              data-motion="draw"
              className={cx(
                'flex-1 origin-bottom rounded-[6px] [--lp-draw-hidden:scale(1,0)]',
                day.key === TODAY ? 'bg-role-strong' : 'bg-role-soft-strong',
              )}
              style={{ height: `${(day.bookings / BUSIEST) * 100}%` }}
            />
          ))}
        </div>
        <div className="text-text-secondary flex gap-2 text-center text-[0.6875rem] font-medium">
          {WEEK.map((day) => (
            <span
              key={day.key}
              data-reveal
              className={cx('flex-1', day.key === TODAY && 'text-role-text font-semibold')}
            >
              {t(`audiences.admin.days.${day.key}`)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
