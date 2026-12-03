import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar, StatusChip } from '@components/ui';
import { cx } from '@lib/cx';
import { mockCard, mockLabel } from '../mock-styles';
import { DemoFrame } from './DemoFrame';
import { cycleSteps, useDemoFrame, type DemoProps } from './useDemoFrame';

const STEPS = cycleSteps([900]);

const LISTED = 1;

const GROUPS = [
  {
    key: 'allergies',
    items: [
      { key: 'dipyrone', tone: 'danger', order: 0 },
      { key: 'penicillin', tone: 'danger', order: 1 },
    ],
  },
  { key: 'problems', items: [{ key: 'hypertension', tone: 'warning', order: 2 }] },
] as const;

export function ChartDemo({ playing }: DemoProps) {
  const { t } = useTranslation('landing');
  const { frame, lap } = useDemoFrame(STEPS, playing);
  const listed = frame >= LISTED;
  return (
    <DemoFrame lap={lap} className="my-auto p-4">
      <div className={cx(mockCard, 'flex flex-col gap-4 p-4')}>
        <div className="flex items-center gap-2.5">
          <Avatar name={t('mock.patient')} role="patient" size="sm" />
          <span className="text-sm font-semibold">{t('features.chart.title')}</span>
        </div>
        {GROUPS.map((group) => (
          <div key={group.key} className="flex flex-col gap-2">
            <span className={mockLabel}>{t(`features.chart.${group.key}`)}</span>
            <ul
              className={cx(
                'flex flex-col items-start gap-1.5',
                group.items.length > 1 ? 'min-h-[3.375rem]' : 'min-h-6',
              )}
            >
              {listed &&
                group.items.map((item) => (
                  <li
                    key={item.key}
                    data-lp-enter="pop"
                    className="flex"
                    style={{ '--lp-n': item.order } as CSSProperties}
                  >
                    <StatusChip tone={item.tone}>{t(`features.chart.${item.key}`)}</StatusChip>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </DemoFrame>
  );
}
