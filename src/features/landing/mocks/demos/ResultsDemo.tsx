import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MeterBar, StatusChip } from '@components/ui';
import { useFlip } from '@hooks/useFlip';
import { cx } from '@lib/cx';
import { mockCard, mockLabel } from '../mock-styles';
import { DemoFrame } from './DemoFrame';
import { cycleSteps, useDemoFrame, type DemoProps } from './useDemoFrame';

const STEPS = cycleSteps([1400]);

const ARRIVED = 1;

type MeteredExam = 'cholesterol' | 'glucose';

const METER: Record<MeteredExam, { share: number; low: number; high: number }> = {
  cholesterol: { share: 168 / 300, low: 0, high: 190 / 300 },
  glucose: { share: 92 / 140, low: 70 / 140, high: 99 / 140 },
};

interface ExamRowProps {
  name: string;
  aside: ReactNode;
  children: ReactNode;
  fresh?: boolean;
}

function ExamRow({ name, aside, children, fresh = false }: ExamRowProps) {
  return (
    <li
      data-flip
      data-lp-enter={fresh ? 'drop' : undefined}
      className={cx(mockCard, 'flex h-[3.75rem] flex-col justify-center gap-2 px-3')}
    >
      <span className="flex min-w-0 items-center gap-2 text-[0.8125rem]">
        <span className="min-w-0 truncate font-semibold">{name}</span>
        {aside}
      </span>
      {children}
    </li>
  );
}

function MeteredRow({ exam, fresh = false }: { exam: MeteredExam; fresh?: boolean }) {
  const { t } = useTranslation('landing');
  const { share, low, high } = METER[exam];
  return (
    <ExamRow
      name={t(`features.results.${exam}.name`)}
      fresh={fresh}
      aside={
        <>
          {fresh && <StatusChip tone="info">{t('features.results.new')}</StatusChip>}
          <span className="ms-auto shrink-0 font-semibold tabular-nums">
            {t(`features.results.${exam}.value`)}
          </span>
        </>
      }
    >
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <MeterBar
            share={share}
            className={fresh ? 'motion-safe:[animation-delay:var(--duration-slow)]' : undefined}
          />
          <span
            className="pointer-events-none absolute -inset-y-[3px] rounded-full shadow-[inset_0_0_0_1.5px_var(--success)]"
            style={{ insetInlineStart: `${low * 100}%`, width: `${(high - low) * 100}%` }}
          />
        </div>
        <span className="text-text-secondary shrink-0 text-[0.6875rem] tabular-nums">
          {t(`features.results.${exam}.range`)}
        </span>
      </div>
    </ExamRow>
  );
}

export function ResultsDemo({ playing }: DemoProps) {
  const { t } = useTranslation('landing');
  const { frame, lap } = useDemoFrame(STEPS, playing);
  const list = useRef<HTMLUListElement>(null);
  useFlip(list, frame);
  return (
    <DemoFrame lap={lap} className="my-auto gap-3 p-4">
      <span className={mockLabel}>{t('mock.patientHome.exams')}</span>
      <ul ref={list} data-cascade className="flex min-h-[12.25rem] flex-col gap-2">
        {frame >= ARRIVED && <MeteredRow key="cholesterol" exam="cholesterol" fresh />}
        <MeteredRow key="glucose" exam="glucose" />
        <ExamRow
          key="bloodCount"
          name={t('mock.bloodCount')}
          aside={
            <StatusChip tone="info" className="ms-auto">
              {t('mock.patientHome.available')}
            </StatusChip>
          }
        >
          <span className="text-text-secondary text-[0.6875rem] tabular-nums">
            {t('features.results.bloodCountDate')}
          </span>
        </ExamRow>
      </ul>
    </DemoFrame>
  );
}
