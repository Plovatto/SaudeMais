import { useQuery } from '@tanstack/react-query';
import { useEffectEvent, useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuClipboardList, LuLock, LuPanelRightClose, LuPanelRightOpen } from 'react-icons/lu';
import { AllergyRow, MedicationRow, ProblemRow } from '@components/clinical-lists/ClinicalRows';
import { fetchClinicalSummary, type ClinicalSummary } from '@components/clinical-lists/clinical-lookup-api';
import { IconButton, QueryError, Skeleton, Swap } from '@components/ui';
import { overline } from '@components/ui/styles';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { cascade } from '@lib/cascade';
import { cx } from '@lib/cx';
import { formatCivilDate } from '@lib/date';
import { MOTION_MS } from '@lib/motion';
import { queryKeys } from '@lib/query-keys';
import { queryState } from '@lib/query-state';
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
    <div className="divide-border flex flex-col divide-y *:py-4 *:first:pt-0 *:last:pb-0">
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
  const state = queryState(query, query.data);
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

function useOnChange(when: boolean, run: () => void | (() => void)) {
  const first = useRef(true);
  const latest = useEffectEvent(run);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    return when ? latest() : undefined;
  }, [when]);
}

function useFocusOnChange(ref: RefObject<HTMLElement | null>, when: boolean) {
  useOnChange(when, () => ref.current?.focus());
}

export function PatientContextAside({
  id,
  open,
  onToggle,
  patientId,
}: {
  id: string;
  open: boolean;
  onToggle: () => void;
  patientId: string;
}) {
  const { t } = useTranslation('visitAssessment');
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useFocusOnChange(closeRef, open);
  useOnChange(open, () =>
    bodyRef.current ? cascade(bodyRef.current, { start: MOTION_MS.fast }) : undefined,
  );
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
      <div className="border-border flex max-h-[calc(100dvh-8rem)] w-[300px] flex-col gap-3 border-s ps-6">
        <div className="flex items-center gap-2">
          <h3 className="text-text min-w-0 flex-1 text-[0.9375rem] font-semibold">{t('context.title')}</h3>
          <IconButton
            ref={closeRef}
            label={t('context.hide')}
            icon={<LuPanelRightClose />}
            aria-expanded={open}
            aria-controls={id}
            onClick={onToggle}
            className="size-9 lg:size-9"
          />
        </div>
        <div ref={bodyRef} className="-me-3 [scrollbar-width:thin] overflow-y-auto overscroll-contain pe-3">
          <PatientContextPanel patientId={patientId} />
        </div>
      </div>
    </aside>
  );
}

export interface PatientContextToggleProps {
  asideId: string;
  open: boolean;
  onToggle: () => void;
}

export function PatientContextToggle({ asideId, open, onToggle }: PatientContextToggleProps) {
  const { t } = useTranslation('visitAssessment');
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useFocusOnChange(buttonRef, desktop && !open);
  if (desktop && open) return null;
  return (
    <IconButton
      ref={buttonRef}
      label={t(open ? 'context.hide' : 'context.show')}
      icon={desktop ? <LuPanelRightOpen /> : <LuClipboardList />}
      {...(desktop ? { 'aria-expanded': open, 'aria-controls': asideId } : { 'aria-pressed': open })}
      onClick={onToggle}
      className={cx('size-9 lg:size-9', open && 'bg-role-soft text-role-text can-hover:bg-role-soft-strong')}
    />
  );
}
