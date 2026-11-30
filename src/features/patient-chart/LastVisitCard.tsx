import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuLock } from 'react-icons/lu';
import { Button, Collapse, ListMessage, SectionCard } from '@components/ui';
import { formatCivilDate } from '@lib/date';
import type { LastVisit } from './clinical-api';

const NOTE_FIELDS = ['chiefComplaint', 'findings', 'plan', 'patientInstructions'] as const;

function NoteFields({ note }: { note: NonNullable<LastVisit['note']> }) {
  const { t } = useTranslation('clinicalLists');
  const shown = NOTE_FIELDS.filter((field) => note[field]);
  return (
    <dl className="flex flex-col gap-3 px-4 pt-1 pb-4 lg:px-5">
      {shown.map((field) => (
        <div key={field} className="flex flex-col gap-0.5">
          <dt className="text-text-muted text-xs font-medium">{t(`lastVisit.fields.${field}`)}</dt>
          <dd className="text-text text-sm break-words whitespace-pre-line">{note[field]}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LastVisitCard({ visit, className }: { visit: LastVisit | null; className?: string }) {
  const { t } = useTranslation('clinicalLists');
  const [open, setOpen] = useState(false);
  return (
    <SectionCard flush className={className} title={t('lastVisit.title')}>
      {visit ? (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 lg:px-5">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-text text-sm font-semibold">
                {t('lastVisit.when', {
                  date: formatCivilDate(visit.startsAt),
                  specialty: visit.specialty.name,
                })}
              </span>
              <span className="text-text-secondary text-sm">
                {visit.own ? t('lastVisit.withYou') : t('lastVisit.with', { doctor: visit.doctor.fullName })}
              </span>
            </div>
            {visit.note && (
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={open}
                icon={
                  <LuChevronDown
                    className={open ? 'rotate-180 transition-transform' : 'transition-transform'}
                  />
                }
                onClick={() => setOpen((current) => !current)}
              >
                {t(open ? 'lastVisit.hideNote' : 'lastVisit.showNote')}
              </Button>
            )}
          </div>
          {visit.note ? (
            <Collapse open={open}>
              <NoteFields note={visit.note} />
            </Collapse>
          ) : (
            <p className="text-text-muted flex items-center gap-2 px-4 pb-4 text-sm lg:px-5">
              {visit.noteHidden && <LuLock aria-hidden className="shrink-0" />}
              {t(visit.noteHidden ? 'lastVisit.hidden' : 'lastVisit.noNote')}
            </p>
          )}
        </>
      ) : (
        <ListMessage>{t('lastVisit.none')}</ListMessage>
      )}
    </SectionCard>
  );
}
