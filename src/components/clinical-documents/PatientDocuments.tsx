import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Reveal } from '@components/ui';
import { overline } from '@components/ui/styles';
import { IssuedDocuments } from './IssuedDocuments';
import { bookingDocumentsQuery } from './documents-api';

export function PatientDocuments({ bookingId }: { bookingId: string }) {
  const { t } = useTranslation('documents');
  const titleId = useId();
  const [page, setPage] = useState(1);
  const query = useQuery(bookingDocumentsQuery(bookingId, page));
  const shown = (query.data?.total ?? 0) > 0 || query.isError;

  return (
    <Reveal value={shown || null} className="[--reveal-gap:--spacing(4.5)]">
      {() => (
        <section aria-labelledby={titleId} className="border-border flex flex-col gap-3 border-t pt-[18px]">
          <h3 id={titleId} className={overline}>
            {t('section.title')}
          </h3>
          <IssuedDocuments
            query={query}
            viewer="patient"
            page={page}
            onPageChange={setPage}
            empty={t('section.emptyPatient')}
          />
        </section>
      )}
    </Reveal>
  );
}
