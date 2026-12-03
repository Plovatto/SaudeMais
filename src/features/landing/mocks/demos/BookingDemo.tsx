import { useTranslation } from 'react-i18next';
import { Avatar, MonthCalendar, RadioChips, SuccessCheck, Swap } from '@components/ui';
import { buttonClass } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { weekdayOf } from '@lib/date';
import { mockCard, mockLabel } from '../mock-styles';
import { DemoFrame } from './DemoFrame';
import { cascadeOnMount, cycleSteps, useDemoFrame, type DemoProps } from './useDemoFrame';

const STEPS = cycleSteps([900, 900, 1100, 900, 500]);

const FRAME = { day: 1, slots: 2, time: 3, press: 4, done: 5 } as const;

const MONTH = { from: '2026-12-01', to: '2026-12-31', today: '2026-12-10' } as const;

const DAY = '2026-12-11';

const isOpen = (date: string) => date >= MONTH.today && weekdayOf(date) % 6 !== 0;

const ignore = () => undefined;

type Slot = 'early' | 'chosen' | 'late';

export function BookingDemo({ playing }: DemoProps) {
  const { t } = useTranslation('landing');
  const { frame, lap } = useDemoFrame(STEPS, playing);
  const doctor = t('mock.doctor');
  const slotsShown = frame >= FRAME.slots;
  const done = frame >= FRAME.done;
  const slots: { value: Slot; label: string }[] = [
    { value: 'early', label: t('features.booking.early') },
    { value: 'chosen', label: t('mock.patientHome.time') },
    { value: 'late', label: t('features.booking.late') },
  ];
  return (
    <DemoFrame lap={lap} className="mx-auto my-auto max-w-[26rem] gap-3 p-3 sm:p-5">
      <div className={cx(mockCard, 'flex items-center gap-3 p-3')}>
        <Avatar name={doctor} role="doctor" size="md" />
        <span className="flex min-w-0 flex-col">
          <span className="text-[0.9375rem] leading-tight font-bold">{t('mock.specialty')}</span>
          <span className="text-text-secondary truncate text-xs">{doctor}</span>
        </span>
      </div>
      <div className={cx(mockCard, 'p-3')}>
        <MonthCalendar
          label={t('features.booking.calendar')}
          isOpen={isOpen}
          selected={frame >= FRAME.day ? DAY : ''}
          onSelect={ignore}
          from={MONTH.from}
          to={MONTH.to}
          today={MONTH.today}
          marked
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className={mockLabel}>{t('features.booking.slots')}</span>
        <div
          key={slotsShown ? 'shown' : 'hidden'}
          ref={slotsShown ? cascadeOnMount : undefined}
          className={cx('tabular-nums', !slotsShown && 'invisible')}
        >
          <RadioChips
            legend={t('features.booking.slots')}
            hideLegend
            variant="segment"
            options={slots}
            value={frame >= FRAME.time ? 'chosen' : undefined}
            onValueChange={ignore}
          />
        </div>
      </div>
      <div className="relative h-11">
        <Swap state={done ? 'done' : 'confirm'} sequential>
          {done ? (
            <div className="flex h-full items-center gap-3">
              <SuccessCheck label={t('features.booking.done')} className="size-9" />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold">{t('features.booking.done')}</span>
                <span className="text-text-secondary text-xs tabular-nums">{t('hero.confirmed.when')}</span>
              </span>
            </div>
          ) : (
            <span
              data-lp-press={frame === FRAME.press ? '' : undefined}
              className={cx(buttonClass({ fullWidth: true }), 'h-full')}
            >
              {t('features.booking.confirm')}
            </span>
          )}
        </Swap>
      </div>
    </DemoFrame>
  );
}
