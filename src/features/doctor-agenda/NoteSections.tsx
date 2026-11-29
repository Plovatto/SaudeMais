import { useTranslation } from 'react-i18next';
import { Note } from '@components/bookings/BookingDetails';
import { AnimatedList } from '@components/ui';
import { overline } from '@components/ui/styles';
import type { NoteKey } from '@constants/visit-record';
import { formatDateTime } from '@lib/date';
import type { VisitRecord } from './doctor-api';
import { filledNoteTexts } from './record-schema';

export type Addendum = VisitRecord['addenda'][number];

export function NoteTextList({ note }: { note: Partial<Record<NoteKey, string | null>> | null | undefined }) {
  const { t } = useTranslation('visitRecord');
  const notes = filledNoteTexts(note);
  if (notes.length === 0) return null;
  return (
    <dl className="flex flex-col gap-2">
      {notes.map(({ key, text }) => (
        <Note key={key} label={t(`note.${key}`)}>
          {text}
        </Note>
      ))}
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
