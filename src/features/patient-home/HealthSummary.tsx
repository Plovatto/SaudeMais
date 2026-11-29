import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { LuHeart } from 'react-icons/lu';
import { Reveal, SectionCard, Skeleton, Swap } from '@components/ui';
import { tile } from '@components/ui/styles';
import { formatAgo, formatDateTime } from '@lib/date';
import { formatCount, formatMeasurement } from '@lib/number';
import type { PatientHome } from './patient-home-api';

type HomeMetrics = PatientHome['metrics'];

function ScaleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 16a4 4 0 0 0-8 0M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 12l2-3" />
    </svg>
  );
}

const measures = (t: TFunction<'patientHome'>, { bloodPressure, weight }: Partial<HomeMetrics>) => [
  {
    label: t('health.bloodPressure'),
    icon: <LuHeart />,
    reading: bloodPressure && {
      value: `${formatCount(bloodPressure.systolic)}/${formatCount(bloodPressure.diastolic)}`,
      unit: 'mmHg',
      recordedAt: bloodPressure.recordedAt,
    },
  },
  {
    label: t('health.weight'),
    icon: <ScaleIcon />,
    reading: weight && { value: formatMeasurement(weight.kg), unit: 'kg', recordedAt: weight.recordedAt },
  },
];

export function HealthSummary({ metrics }: { metrics: HomeMetrics | undefined }) {
  const { t } = useTranslation('patientHome');
  const items = measures(t, metrics ?? {});
  return (
    <SectionCard title={t('health.title')}>
      <Swap state={metrics ? 'ready' : 'loading'}>
        <ul className="divide-border flex flex-col divide-y">
          {items.map(({ label, icon, reading }) => (
            <li key={label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span aria-hidden className={tile}>
                {icon}
              </span>
              <p className="flex min-w-0 flex-1 flex-col">
                <span className="text-text-muted text-xs/normal">{label}</span>
                <span className="text-text text-sm/[1.35] font-semibold tabular-nums">
                  {metrics === undefined ? (
                    <Skeleton className="mt-1 h-4 w-24" />
                  ) : reading ? (
                    <>
                      {reading.value}{' '}
                      <span className="text-text-muted text-xs font-medium">{reading.unit}</span>
                    </>
                  ) : (
                    <>
                      <span aria-hidden>—</span>
                      <span className="sr-only">{t('health.noRecord')}</span>
                    </>
                  )}
                </span>
              </p>
              {reading && (
                <time
                  dateTime={reading.recordedAt}
                  title={formatDateTime(reading.recordedAt)}
                  className="text-text-muted shrink-0 text-xs/normal"
                >
                  {formatAgo(reading.recordedAt)}
                </time>
              )}
            </li>
          ))}
        </ul>
      </Swap>
      <Reveal
        value={(metrics && items.every(({ reading }) => !reading)) || null}
        className="[--reveal-gap:--spacing(4)]"
      >
        {() => <p className="text-text-muted text-xs">{t('health.hint')}</p>}
      </Reveal>
    </SectionCard>
  );
}
