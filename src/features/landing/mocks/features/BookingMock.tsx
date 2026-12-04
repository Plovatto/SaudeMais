import { useTranslation } from 'react-i18next';
import { Avatar } from '@components/ui';
import { cx } from '@lib/cx';
import { addDays, dayTile, middayOf } from '@lib/date';
import { featureMock, mockCard, mockSurface } from '../mock-styles';

const MONDAY = '2026-12-07';

const WEEK = Array.from({ length: 5 }, (_, index) => addDays(MONDAY, index));

const DAY = '2026-12-11';

const chosen = 'bg-role-strong text-on-role';

export function BookingMock() {
  const { t } = useTranslation('landing');
  const doctor = t('mock.doctor');
  const slots = [
    { key: 'early', label: t('features.booking.early') },
    { key: 'chosen', label: t('mock.patientHome.time') },
    { key: 'late', label: t('features.booking.late') },
  ];
  return (
    <div className={featureMock}>
      <div data-reveal className={cx(mockCard, 'flex items-center gap-3 p-3')}>
        <Avatar name={doctor} role="doctor" size="sm" />
        <span className="flex min-w-0 flex-col">
          <span className="text-sm leading-tight font-semibold">{t('mock.specialty')}</span>
          <span className="text-text-secondary truncate text-xs">{doctor}</span>
        </span>
      </div>
      <div data-reveal className={cx(mockCard, 'grid grid-cols-5 gap-1 p-1.5')}>
        {WEEK.map((day) => {
          const { weekday, day: number } = dayTile(middayOf(day));
          const on = day === DAY;
          return (
            <span
              key={day}
              data-reveal
              data-motion="pop"
              className={cx('rounded-tile flex flex-col items-center gap-1 py-2', on ? chosen : 'text-text')}
            >
              <span
                className={cx(
                  'text-[0.625rem] font-semibold tracking-[0.06em] uppercase',
                  on ? 'text-on-role/80' : 'text-text-muted',
                )}
              >
                {weekday}
              </span>
              <span className="text-base leading-none font-semibold tabular-nums">{number}</span>
            </span>
          );
        })}
      </div>
      <div className="grid grid-cols-3 gap-1.5 tabular-nums">
        {slots.map((slot) => (
          <span
            key={slot.key}
            data-reveal
            data-motion="pop"
            className={cx(
              'rounded-full py-2 text-center text-xs font-semibold',
              slot.key === 'chosen' ? chosen : cx(mockSurface, 'text-text'),
            )}
          >
            {slot.label}
          </span>
        ))}
      </div>
    </div>
  );
}
