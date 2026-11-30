import { useTranslation } from 'react-i18next';
import { LuMail, LuPhone } from 'react-icons/lu';
import { Avatar, Card, Skeleton, Swap } from '@components/ui';
import { buttonClass } from '@components/ui/styles';
import { sexLabels } from '@constants/sexes';
import { formatCount } from '@lib/number';
import type { PatientSummary } from './chart-api';

const COUNTS = ['completed', 'noShow', 'awaitingRecord', 'upcoming'] as const;

const shownCounts = (counts: PatientSummary['counts']) =>
  COUNTS.filter((key) => key !== 'awaitingRecord' || counts[key] > 0);

export function PatientHeader({ summary, name }: { summary: PatientSummary | undefined; name: string }) {
  const { t } = useTranslation('patientChart');
  const patient = summary?.patient;
  return (
    <Card
      as="section"
      aria-label={t('header.label')}
      className="flex flex-col gap-4 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <Avatar name={name} seed={patient?.id ?? name} role="patient" size="xl" />
        <div className="flex min-w-0 flex-col gap-1">
          <Swap state={patient ? 'ready' : 'loading'}>
            {patient ? (
              <p className="text-text-secondary flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                <span>
                  {[
                    patient.sex && sexLabels[patient.sex],
                    patient.age === null ? t('header.noAge') : t('header.age', { count: patient.age }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                {patient.cpf && (
                  <span className="text-text-secondary bg-surface-strong rounded-full px-2 text-xs tabular-nums">
                    <span aria-hidden>{t('header.cpf', { cpf: patient.cpf })}</span>
                    <span className="sr-only">{t('header.cpfLabel')}</span>
                  </span>
                )}
              </p>
            ) : (
              <Skeleton className="h-4 w-20" />
            )}
          </Swap>
          <Swap state={summary ? 'ready' : 'loading'}>
            {summary ? (
              <ul aria-label={t('header.counts')} className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                {shownCounts(summary.counts).map((key) => (
                  <li key={key} className="text-text-secondary">
                    <b className="text-text font-semibold tabular-nums">{formatCount(summary.counts[key])}</b>{' '}
                    {t(`header.${key}`, { count: summary.counts[key] })}
                  </li>
                ))}
              </ul>
            ) : (
              <Skeleton className="h-4 w-48" />
            )}
          </Swap>
        </div>
      </div>
      {patient && (
        <div className="motion-safe:animate-fade flex gap-2 *:flex-1 sm:*:flex-none">
          {patient.phone && (
            <a href={`tel:${patient.phone}`} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
              <LuPhone aria-hidden />
              {t('header.call')}
            </a>
          )}
          <a href={`mailto:${patient.email}`} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
            <LuMail aria-hidden />
            {t('header.email')}
          </a>
        </div>
      )}
    </Card>
  );
}
