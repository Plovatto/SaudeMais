import { useQuery } from '@tanstack/react-query';
import { useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuClipboardList, LuLock, LuPanelRightClose, LuPanelRightOpen } from 'react-icons/lu';
import { AllergyRow, MedicationRow, ProblemRow } from '@components/clinical-lists/ClinicalRows';
import { Button, Drawer, DrawerBody, QueryError, Skeleton, Swap } from '@components/ui';
import { overline } from '@components/ui/styles';
import { fetchClinicalSummary, type ClinicalSummary } from '@features/patient-chart/clinical-api';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { cx } from '@lib/cx';
import { formatCivilDate } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { NoteTextList } from './NoteSections';

const muted = 'text-text-secondary text-sm';

function ContextSection({ title, children }: { title: string; children: ReactNode }) {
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

interface ContextListProps<T> {
  title: string;
  items: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  empty: string;
}

function ContextList<T>({ title, items, keyOf, renderItem, empty }: ContextListProps<T>) {
  return (
    <ContextSection title={title}>
      {items.length > 0 ? (
        <ul className="rounded-tile border-border divide-border divide-y overflow-hidden border">
          {items.map((item) => (
            <li key={keyOf(item)}>{renderItem(item)}</li>
          ))}
        </ul>
      ) : (
        <p className={muted}>{empty}</p>
      )}
    </ContextSection>
  );
}

function LastVisitSection({ visit }: { visit: ClinicalSummary['lastVisit'] }) {
  const { t } = useTranslation('clinicalLists');
  return (
    <ContextSection title={t('lastVisit.title')}>
      {visit ? (
        <div className="flex flex-col gap-2">
          <p className="text-text text-sm font-semibold">
            {t('lastVisit.when', { date: formatCivilDate(visit.startsAt), specialty: visit.specialty.name })}
            <span className="text-text-secondary block font-normal">
              {visit.own ? t('lastVisit.withYou') : t('lastVisit.with', { doctor: visit.doctor.fullName })}
            </span>
          </p>
          {visit.note ? (
            <NoteTextList note={visit.note} />
          ) : (
            <p className={cx(muted, 'flex items-start gap-2')}>
              {visit.noteHidden && <LuLock aria-hidden className="mt-0.5 shrink-0" />}
              {t(visit.noteHidden ? 'lastVisit.hidden' : 'lastVisit.noNote')}
            </p>
          )}
        </div>
      ) : (
        <p className={muted}>{t('lastVisit.none')}</p>
      )}
    </ContextSection>
  );
}

function SummarySections({ summary }: { summary: ClinicalSummary }) {
  const { t } = useTranslation('clinicalLists');
  const { allergies, problems, medications } = summary;
  return (
    <div className="flex flex-col gap-5">
      <ContextList
        title={t('allergies.title')}
        items={allergies.items}
        keyOf={(entry) => entry.id}
        renderItem={(entry) => <AllergyRow entry={entry} />}
        empty={t(
          `allergyState.prompt.doctor.${allergies.state === 'no_known_allergies' ? 'denied' : 'unknown'}`,
        )}
      />
      <ContextList
        title={t('problems.title')}
        items={[...problems.confirmed, ...problems.hypotheses]}
        keyOf={(entry) => entry.id}
        renderItem={(entry) => <ProblemRow entry={entry} />}
        empty={t('problems.empty')}
      />
      <ContextList
        title={t('medications.title')}
        items={medications}
        keyOf={(entry) => entry.id}
        renderItem={(entry) => <MedicationRow entry={entry} />}
        empty={t('medications.empty')}
      />
      <LastVisitSection visit={summary.lastVisit} />
    </div>
  );
}

export function PatientContextPanel({ patientId }: { patientId: string }) {
  const query = useQuery({
    queryKey: queryKeys.doctor.clinicalSummary(patientId),
    queryFn: ({ signal }) => fetchClinicalSummary(patientId, signal),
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
        <DrawerBody>{sheet && !desktop && <PatientContextPanel patientId={patientId} />}</DrawerBody>
      </Drawer>
    </>
  );
}
