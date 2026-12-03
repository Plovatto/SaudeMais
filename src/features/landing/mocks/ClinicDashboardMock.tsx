import { useTranslation } from 'react-i18next';
import { LuFileSpreadsheet, LuFileText } from 'react-icons/lu';
import { Avatar, Heatmap, StatTile, StatusChip } from '@components/ui';
import { buttonClass } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { formatPercent } from '@lib/number';
import { MockNav } from './MockNav';
import { mockCard, mockLabel, mockWide } from './mock-styles';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'] as const;

const HOURS = ['h8', 'h10', 'h12', 'h14', 'h16'] as const;

const OCCUPANCY = [
  [6, 9, 4, 7, 5],
  [5, 8, 3, 6, 4],
  [7, 10, 5, 8, 6],
  [5, 8, 4, 6, 3],
  [2, 3, 1, 2, 1],
];

const WEEK_BOOKINGS = OCCUPANCY.flat().reduce((total, value) => total + value, 0);

const ATTENDANCE = 0.94;

const USERS = [
  { key: 'doctor', name: 'mock.doctor', role: 'doctor' },
  { key: 'marina', name: 'mock.patient', role: 'patient' },
  { key: 'joao', name: 'audiences.doctor.names.joao', role: 'patient' },
] as const;

const EXPORTS = [
  { key: 'exportExcel', Icon: LuFileSpreadsheet },
  { key: 'exportPdf', Icon: LuFileText },
] as const;

function ExportButtons({ className }: { className?: string }) {
  const { t } = useTranslation('landing');
  return (
    <div className={cx('gap-2', className)}>
      {EXPORTS.map(({ key, Icon }) => (
        <span key={key} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
          <Icon aria-hidden className="size-4" />
          {t(`audiences.admin.${key}`)}
        </span>
      ))}
    </div>
  );
}

export function ClinicDashboardMock() {
  const { t } = useTranslation('landing');
  const rows = DAYS.map((day) => ({
    key: day,
    label: t(`audiences.admin.days.${day}.label`),
    short: t(`audiences.admin.days.${day}.short`),
  }));
  const columns = HOURS.map((hour) => {
    const label = t(`audiences.admin.hours.${hour}`);
    return { key: hour, label, short: label };
  });
  return (
    <div className="bg-canvas text-text @container flex h-full flex-col">
      <div
        data-cascade
        className={cx(
          'flex min-h-0 flex-1 flex-col gap-3 px-4 pt-1 pb-3',
          mockWide.grid,
          '@min-[34rem]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @min-[34rem]:grid-rows-[auto_auto_minmax(0,1fr)]',
        )}
      >
        <div className={cx('flex items-center justify-between gap-3', mockWide.full)}>
          <span className="truncate text-[0.9375rem] font-bold">{t('audiences.admin.clinic')}</span>
          <ExportButtons className={mockWide.shown} />
        </div>
        <div className="grid grid-cols-2 gap-3 @min-[34rem]:col-start-2 @min-[34rem]:row-start-2">
          <StatTile compact label={t('audiences.admin.week')} value={WEEK_BOOKINGS} />
          <StatTile
            compact
            label={t('audiences.admin.attendance')}
            value={ATTENDANCE}
            format={formatPercent}
          />
        </div>
        <div
          className={cx(
            mockCard,
            'flex-col gap-2 p-3.5 @min-[34rem]:col-start-1 @min-[34rem]:row-span-2 @min-[34rem]:row-start-2',
            mockWide.shown,
          )}
        >
          <span className={mockLabel}>{t('audiences.admin.occupancy')}</span>
          <Heatmap
            label={t('audiences.admin.occupancy')}
            rowHeader={t('audiences.admin.day')}
            rows={rows}
            columns={columns}
            values={OCCUPANCY}
            describe={(count) => t('audiences.admin.bookings', { count })}
            peakLabel={t('audiences.admin.peak')}
          />
        </div>
        <div
          className={cx(
            mockCard,
            'flex flex-col gap-1 p-3 @min-[34rem]:col-start-2 @min-[34rem]:row-start-3',
          )}
        >
          <span className={cx(mockLabel, 'px-1 pb-1')}>{t('audiences.admin.users')}</span>
          <ul data-cascade className="flex flex-col">
            {USERS.map(({ key, name, role }) => (
              <li key={key} className="flex items-center gap-2.5 px-1 py-1.5">
                <Avatar name={t(name)} role={role} size="sm" />
                <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-semibold">{t(name)}</span>
                <StatusChip tone={role === 'doctor' ? 'accent' : 'neutral'} dot={false}>
                  {t(`audiences.tabs.${role}`)}
                </StatusChip>
              </li>
            ))}
          </ul>
        </div>
        <ExportButtons className={cx('flex flex-col', mockWide.hidden)} />
      </div>
      <MockNav role="admin" layout="dock" className={mockWide.hidden} />
    </div>
  );
}
