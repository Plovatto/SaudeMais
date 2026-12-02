import { useTranslation } from 'react-i18next';
import { LuHeart } from 'react-icons/lu';
import { ScaleIcon, StatTile, stagger } from '@components/ui';
import { civilDateInSaoPaulo, formatAgo, formatDate } from '@lib/date';
import { formatList } from '@lib/intl';
import { formatMeasurement, formatPressure } from '@lib/number';
import type { PatientSummary } from './chart-api';

export function MetricTrends({ summary }: { summary: PatientSummary | undefined }) {
  const { t } = useTranslation('patientChart');
  const pressure = summary?.metrics.bloodPressure;
  const weight = summary?.metrics.weight;
  const loaded = summary !== undefined;
  const describe = (metric: string, points: readonly { recordedAt: string; text: string }[]) =>
    points.length > 1 &&
    t('trends.trend', {
      metric,
      values: formatList(
        points.map(
          ({ recordedAt, text }) => `${formatDate(civilDateInSaoPaulo(new Date(recordedAt)))} ${text}`,
        ),
      ),
    });
  const pressureTrend = summary?.series.bloodPressure ?? [];
  const weightTrend = summary?.series.weight ?? [];
  const tiles = [
    {
      key: 'pressure',
      label: t('trends.bloodPressure'),
      icon: <LuHeart />,
      value: pressure
        ? `${formatPressure(pressure.systolic, pressure.diastolic)} mmHg`
        : loaded
          ? t('trends.noRecord')
          : undefined,
      recordedAt: pressure?.recordedAt,
      trend: pressureTrend.map(({ systolic }) => systolic),
      summary: describe(
        t('trends.bloodPressure'),
        pressureTrend.map(({ recordedAt, systolic, diastolic }) => ({
          recordedAt,
          text: formatPressure(systolic, diastolic),
        })),
      ),
    },
    {
      key: 'weight',
      label: t('trends.weight'),
      icon: <ScaleIcon />,
      value: weight ? `${formatMeasurement(weight.kg)} kg` : loaded ? t('trends.noRecord') : undefined,
      recordedAt: weight?.recordedAt,
      trend: weightTrend.map(({ kg }) => kg),
      summary: describe(
        t('trends.weight'),
        weightTrend.map(({ recordedAt, kg }) => ({ recordedAt, text: `${formatMeasurement(kg)} kg` })),
      ),
    },
  ];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
      {tiles.map((tile, index) => (
        <div key={tile.key} className={stagger(index + 1)}>
          <StatTile
            label={tile.label}
            icon={tile.icon}
            value={tile.value}
            foot={tile.recordedAt && t('trends.recorded', { when: formatAgo(tile.recordedAt) })}
            trend={tile.trend}
            className="h-full"
          />
          {tile.summary && <p className="sr-only">{tile.summary}</p>}
        </div>
      ))}
    </div>
  );
}
