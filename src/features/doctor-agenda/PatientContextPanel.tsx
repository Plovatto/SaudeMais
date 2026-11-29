import { useQuery } from '@tanstack/react-query';
import { useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuClipboardList, LuPanelRightClose, LuPanelRightOpen } from 'react-icons/lu';
import { Button, Drawer, DrawerBody, QueryError, Skeleton, Swap } from '@components/ui';
import { overline } from '@components/ui/styles';
import { fetchPatientSummary, type PatientSummary } from '@features/patient-chart';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { cx } from '@lib/cx';
import { formatCivilDate } from '@lib/date';
import { formatMeasurement, formatPressure } from '@lib/number';
import { queryKeys } from '@lib/query-keys';

export function ContextSection({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <h3 id={titleId} className={overline}>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Reading({ label, value, at }: { label: string; value: string; at: string }) {
  const { t } = useTranslation('visitAssessment');
  return (
    <div className="bg-surface-muted rounded-field flex flex-col gap-0.5 px-3 py-2">
      <dt className="text-text-secondary text-xs font-semibold">{label}</dt>
      <dd className="text-text text-sm font-semibold tabular-nums">
        {value}{' '}
        <span className="text-text-secondary text-xs font-normal">
          {t('context.recordedOn', { date: formatCivilDate(at) })}
        </span>
      </dd>
    </div>
  );
}

function SummarySections({ summary }: { summary: PatientSummary }) {
  const { t } = useTranslation('visitAssessment');
  const { bloodPressure, weight } = summary.metrics;
  const { age } = summary.patient;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-text-secondary text-sm">
        {age === null ? t('context.noAge') : t('context.age', { count: age })}
      </p>
      <ContextSection title={t('context.metrics')}>
        {bloodPressure || weight ? (
          <dl className="flex flex-col gap-2">
            {bloodPressure && (
              <Reading
                label={t('context.pressure')}
                value={`${formatPressure(bloodPressure.systolic, bloodPressure.diastolic)} mmHg`}
                at={bloodPressure.recordedAt}
              />
            )}
            {weight && (
              <Reading
                label={t('context.weight')}
                value={`${formatMeasurement(weight.kg)} kg`}
                at={weight.recordedAt}
              />
            )}
          </dl>
        ) : (
          <p className="text-text-secondary text-sm">{t('context.noMetrics')}</p>
        )}
      </ContextSection>
    </div>
  );
}

export function PatientContextPanel({ patientId }: { patientId: string }) {
  const query = useQuery({
    queryKey: queryKeys.doctor.patientSummary(patientId),
    queryFn: ({ signal }) => fetchPatientSummary(patientId, signal),
  });
  const state = query.data ? 'ready' : query.isError ? 'error' : 'loading';
  return (
    <div aria-busy={query.isPending} aria-live="polite">
      <Swap state={state}>
        {query.data ? (
          <SummarySections summary={query.data} />
        ) : query.isError ? (
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        )}
      </Swap>
    </div>
  );
}

export function PatientContextAside({
  id,
  open,
  patientId,
}: {
  id: string;
  open: boolean;
  patientId: string;
}) {
  const { t } = useTranslation('visitAssessment');
  const desktop = useMediaQuery(DESKTOP_QUERY);
  if (!desktop) return null;
  return (
    <aside
      id={id}
      aria-label={t('context.title')}
      inert={!open}
      className={cx(
        'sticky top-0 shrink-0 self-start overflow-hidden motion-safe:transition-[width,margin-inline-start,opacity] motion-safe:duration-(--duration-base) motion-safe:ease-out',
        open ? 'ms-6 w-[300px] opacity-100' : 'ms-0 w-0 opacity-0',
      )}
    >
      <div className="border-border flex w-[300px] flex-col gap-4 border-s ps-6">
        <h3 className="text-text text-[0.9375rem] font-semibold">{t('context.title')}</h3>
        <PatientContextPanel patientId={patientId} />
      </div>
    </aside>
  );
}

export interface PatientContextToggleProps {
  asideId: string;
  open: boolean;
  onToggle: () => void;
  patientId: string;
}

export function PatientContextToggle({ asideId, open, onToggle, patientId }: PatientContextToggleProps) {
  const { t } = useTranslation('visitAssessment');
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [sheet, setSheet] = useState(false);
  return (
    <>
      {desktop ? (
        <Button
          ref={buttonRef}
          variant="ghost"
          size="sm"
          icon={open ? <LuPanelRightClose /> : <LuPanelRightOpen />}
          aria-expanded={open}
          aria-controls={asideId}
          onClick={onToggle}
        >
          {t(open ? 'context.hide' : 'context.show')}
        </Button>
      ) : (
        <Button
          ref={buttonRef}
          variant="ghost"
          size="sm"
          icon={<LuClipboardList />}
          aria-haspopup="dialog"
          onClick={() => setSheet(true)}
        >
          {t('context.open')}
        </Button>
      )}
      <Drawer
        open={sheet && !desktop}
        onClose={() => setSheet(false)}
        title={t('context.title')}
        fallbackFocus={buttonRef}
      >
        <DrawerBody>
          <PatientContextPanel patientId={patientId} />
        </DrawerBody>
      </Drawer>
    </>
  );
}
