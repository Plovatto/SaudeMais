import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatedList, StatusChip } from '@components/ui';
import { overline } from '@components/ui/styles';
import type { NoteKey } from '@constants/visit-record';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import type { VisitRecord } from './doctor-api';
import { filledNoteTexts } from './record-schema';

export type Addendum = VisitRecord['addenda'][number];

type Diagnosis = NonNullable<VisitRecord['note']>['diagnoses'][number];

type NoteContent = Partial<Record<NoteKey, string | null>> & { diagnoses?: Diagnosis[] };

function NoteRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 px-3.5 py-3">
      <dt className="text-text-muted text-xs font-semibold">{label}</dt>
      <dd className="text-text text-sm/relaxed break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

function DiagnosisCodes({ diagnoses }: { diagnoses: Diagnosis[] }) {
  const { t } = useTranslation('clinicalLists');
  return (
    <ul className="flex flex-col gap-1.5 whitespace-normal">
      {diagnoses.map(({ icd, verification }) => (
        <li key={icd.id} className="flex items-baseline gap-2">
          <span className="bg-role-soft text-role-text rounded-field shrink-0 px-1.5 py-0.5 text-xs font-semibold tabular-nums">
            {icd.code}
          </span>
          <span className="flex min-w-0 flex-col items-start gap-1">
            <span className={cx(verification === 'hypothesis' && 'italic')}>{icd.name}</span>
            {verification === 'hypothesis' && (
              <StatusChip tone="accent">{t('verification.hypothesis')}</StatusChip>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function NoteTextList({ note }: { note: NoteContent | null | undefined }) {
  const { t } = useTranslation(['visitRecord', 'visitAssessment']);
  const notes = filledNoteTexts(note);
  const diagnoses = note?.diagnoses ?? [];
  if (notes.length === 0) return null;
  const codes = diagnoses.length > 0 && (
    <NoteRow key="diagnoses" label={t('visitAssessment:diagnoses.title')}>
      <DiagnosisCodes diagnoses={diagnoses} />
    </NoteRow>
  );
  const after = notes.some(({ key }) => key === 'assessment') ? 'assessment' : null;
  return (
    <dl className="border-border bg-surface rounded-tile divide-border flex flex-col divide-y border">
      {notes.map(({ key, text }) => (
        <Fragment key={key}>
          <NoteRow label={t(`note.${key}`)}>{text}</NoteRow>
          {key === after && codes}
        </Fragment>
      ))}
      {after === null && codes}
    </dl>
  );
}

export function AddendaList({ addenda, heading = true }: { addenda: Addendum[]; heading?: boolean }) {
  const { t } = useTranslation('visitAssessment');
  if (addenda.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {heading && <h4 className={overline}>{t('addendum.list')}</h4>}
      <AnimatedList
        as="ul"
        items={addenda}
        getKey={(addendum) => addendum.id}
        appear={false}
        className="flex flex-col gap-2"
        renderItem={(addendum) => (
          <div className="border-role-strong/40 bg-surface-muted rounded-field flex flex-col gap-1 border-s-2 px-3 py-2.5">
            <p className="text-text-secondary text-xs font-semibold tabular-nums">
              {t('addendum.byOn', {
                author: addendum.author.fullName,
                date: formatDateTime(addendum.createdAt),
              })}
            </p>
            <p className="text-text break-words whitespace-pre-line">{addendum.text}</p>
          </div>
        )}
      />
    </div>
  );
}
