import { useTranslation } from 'react-i18next';
import { StatusChip } from '@components/ui';
import { cx } from '@lib/cx';
import { featureMock, mockCard } from '../mock-styles';

const VISITS = [
  { key: 'joao', name: 'audiences.doctor.names.joao', type: 'first' },
  { key: 'marina', name: 'mock.patient', type: 'return' },
  { key: 'ana', name: 'audiences.doctor.names.ana', type: 'first' },
] as const;

const NEXT = 'marina';

export function DoctorViewMock() {
  const { t } = useTranslation('landing');
  return (
    <div className={cx(featureMock, mockCard, 'gap-1.5 p-3')}>
      <div data-reveal className="flex items-baseline justify-between gap-2 px-1 pb-1">
        <span className="truncate text-sm font-bold">{t('mock.doctor')}</span>
        <span className="text-text-secondary shrink-0 text-xs tabular-nums">{t('mock.patientHome.day')}</span>
      </div>
      <ul className="flex flex-col gap-0.5">
        {VISITS.map((visit) => {
          const next = visit.key === NEXT;
          return (
            <li
              key={visit.key}
              data-reveal
              data-motion="slide"
              className={cx('rounded-tile flex items-center gap-3 px-2.5 py-2', next && 'bg-role-soft')}
            >
              <span
                className={cx(
                  'w-10 shrink-0 text-xs font-semibold tabular-nums',
                  next ? 'text-role-text' : 'text-text-secondary',
                )}
              >
                {t(`audiences.doctor.visits.${visit.key}`)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[0.8125rem] font-semibold">{t(visit.name)}</span>
                <span className="text-text-secondary flex items-center gap-2 text-xs">
                  <span className="truncate">{t(`audiences.doctor.types.${visit.type}`)}</span>
                  {next ? (
                    <StatusChip tone="info" className="bg-surface shrink-0">
                      {t('audiences.doctor.next')}
                    </StatusChip>
                  ) : undefined}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
