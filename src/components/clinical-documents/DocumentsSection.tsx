import { useQuery } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBan } from 'react-icons/lu';
import { IconButton, Reveal } from '@components/ui';
import { pressableTile, tileLarge } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { DOCUMENT_KINDS } from '@constants/documents';
import type { DoctorAppointment } from '@lib/api/models';
import { canIssueDocuments, DOCUMENT_ICONS, documentTitleKey } from './document-display';
import { appointmentDocumentsQuery, type ClinicalDocument, type DocumentKind } from './documents-api';
import { IssueDocumentDrawer } from './IssueDocumentDrawer';
import { IssuedDocuments } from './IssuedDocuments';
import { RevokeDialog } from './RevokeDialog';

export function DocumentsSection({ appointment }: { appointment: DoctorAppointment }) {
  const { t } = useTranslation('documents');
  const titleId = useId();
  const [page, setPage] = useState(1);
  const [issuing, setIssuing] = useState<DocumentKind | null>(null);
  const [revoking, setRevoking] = useState<ClinicalDocument | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const query = useQuery(appointmentDocumentsQuery(appointment.id, page));
  const shown = (query.data?.total ?? 0) > 0 || query.isError;
  const remember = (element: HTMLElement) => {
    returnFocus.current = element;
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h3 id={titleId} className="sr-only">
        {t('section.title')}
      </h3>
      {canIssueDocuments(appointment) && (
        <div role="group" aria-labelledby={`${titleId}-issue`} className="flex flex-col gap-2">
          <p id={`${titleId}-issue`} className="text-text-muted text-xs font-semibold">
            {t('section.issueLabel')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DOCUMENT_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                aria-label={t(`kinds.${kind}`)}
                className={cx(pressableTile, 'flex min-w-0 flex-col items-center gap-2 px-2 py-3.5')}
                onClick={(event) => {
                  remember(event.currentTarget);
                  setIssuing(kind);
                }}
              >
                <span aria-hidden className={tileLarge}>
                  {DOCUMENT_ICONS[kind]}
                </span>
                <span className="text-text max-w-full truncate text-[0.8125rem] font-semibold">
                  {t(`kindsShort.${kind}`)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <Reveal value={shown || null} className="[--reveal-gap:--spacing(3)]">
        {() => (
          <IssuedDocuments
            query={query}
            viewer="doctor"
            page={page}
            onPageChange={setPage}
            empty={t('section.empty')}
            actions={(document) =>
              document.revokedAt ? null : (
                <IconButton
                  label={t('row.revoke', {
                    kind: t(documentTitleKey(document)),
                    code: document.verificationCode,
                  })}
                  icon={<LuBan />}
                  className="text-danger-text"
                  onClick={(event) => {
                    remember(event.currentTarget);
                    setRevoking(document);
                  }}
                />
              )
            }
          />
        )}
      </Reveal>
      <IssueDocumentDrawer
        appointment={appointment}
        kind={issuing}
        fallbackFocus={returnFocus}
        onClose={() => setIssuing(null)}
        onIssued={() => setPage(1)}
      />
      <RevokeDialog document={revoking} fallbackFocus={returnFocus} onClose={() => setRevoking(null)} />
    </section>
  );
}
