import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { LuHeart } from 'react-icons/lu';
import { Reveal, ScaleIcon, SectionCard, SectionLink, Skeleton, Swap } from '@components/ui';
import { tile } from '@components/ui/styles';
import { MY_HEALTH_PATH } from '@constants/areas';
import { formatAgo, formatDateTime } from '@lib/date';
import { formatMeasurement, formatPressure } from '@lib/number';
import type { PatientHome } from './patient-home-api';

type HomeMetrics = PatientHome['metrics'];

const measures = (t: TFunction<'patientHome'>, { bloodPressure, weight }: Partial<HomeMetrics>) => [
  {
    label: t('health.bloodPressure'),
    icon: <LuHeart />,
    reading: bloodPressure && {
      value: formatPressure(bloodPressure.systolic, bloodPressure.diastolic),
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

export function HealthSummary({
  metrics,
  className,
}: {
  metrics: HomeMetrics | undefined;
  className?: string;
}) {
  const { t } = useTranslation('patientHome');
  const items = measures(t, metrics ?? {});
  return (
    <SectionCard
      title={t('health.title')}
      action={<SectionLink to={MY_HEALTH_PATH}>{t('health.open')}</SectionLink>}
      className={className}
    >
      <Swap state={metrics ? 'ready' : 'loading'}>
        <ul data-cascade className="divide-border flex flex-1 flex-col divide-y">
          {items.map(({ label, icon, reading }) => (
            <li key={label} className="flex flex-1 items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span aria-hidden className={tile}>
                {icon}
              </span>
              <p className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-text-muted text-xs/normal">{label}</span>
                  {reading && (
                    <time
                      dateTime={reading.recordedAt}
                      title={formatDateTime(reading.recordedAt)}
                      className="text-text-muted shrink-0 text-xs/normal"
                    >
                      {formatAgo(reading.recordedAt)}
                    </time>
                  )}
                </span>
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
