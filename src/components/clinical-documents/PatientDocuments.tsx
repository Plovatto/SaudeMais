import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuFolderOpen } from 'react-icons/lu';
import { EmptyState, Skeleton, Swap } from '@components/ui';
import { IssuedDocuments } from './IssuedDocuments';
import { bookingDocumentsQuery } from './documents-api';

export function PatientDocuments({ bookingId }: { bookingId: string }) {
  const { t } = useTranslation('documents');
  const [page, setPage] = useState(1);
  const query = useQuery(bookingDocumentsQuery(bookingId, page));
  const state = query.isPending
    ? 'loading'
    : (query.data?.total ?? 0) > 0 || query.isError
      ? 'list'
      : 'empty';

  return (
    <Swap state={state}>
      {state === 'loading' ? (
        <Skeleton className="rounded-tile h-[74px]" />
      ) : state === 'empty' ? (
        <EmptyState icon={<LuFolderOpen />} title={t('section.emptyPatient')} className="py-6" />
      ) : (
        <IssuedDocuments
          query={query}
          viewer="patient"
          page={page}
          onPageChange={setPage}
          empty={t('section.emptyPatient')}
        />
      )}
    </Swap>
  );
}
