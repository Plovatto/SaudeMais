import { useTranslation } from 'react-i18next';
import { Avatar, StatusChip } from '@components/ui';
import { cx } from '@lib/cx';
import { featureMock, mockCard, mockLabel } from '../mock-styles';

const GROUPS = [
  {
    key: 'allergies',
    items: [
      { key: 'dipyrone', tone: 'danger' },
      { key: 'penicillin', tone: 'danger' },
    ],
  },
  { key: 'problems', items: [{ key: 'hypertension', tone: 'warning' }] },
] as const;

export function ChartMock() {
  const { t } = useTranslation('landing');
  return (
    <div className={cx(featureMock, mockCard, 'gap-4 p-4')}>
      <div data-reveal className="flex items-center gap-2.5">
        <Avatar name={t('mock.patient')} role="patient" size="sm" />
        <span className="flex min-w-0 flex-col">
          <span className="text-sm leading-tight font-semibold">{t('features.chart.title')}</span>
          <span className="text-text-secondary truncate text-xs">{t('mock.patient')}</span>
        </span>
      </div>
      {GROUPS.map((group) => (
        <div key={group.key} className="flex flex-col gap-2">
          <span data-reveal className={mockLabel}>
            {t(`features.chart.${group.key}`)}
          </span>
          <ul className="flex flex-wrap gap-1.5">
            {group.items.map((item) => (
              <li key={item.key} data-reveal data-motion="pop" className="flex">
                <StatusChip tone={item.tone}>{t(`features.chart.${item.key}`)}</StatusChip>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
