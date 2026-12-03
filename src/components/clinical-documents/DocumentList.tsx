import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuDownload } from 'react-icons/lu';
import {
  AnimatedList,
  IconButton,
  IconSlot,
  ListMessage,
  ListSkeleton,
  Loaded,
  Pagination,
  QueryError,
  Reveal,
  Spinner,
  StatusChip,
  Swap,
} from '@components/ui';
import { softTones } from '@components/ui/styles';
import type { Page } from '@lib/api/page';
import { cx } from '@lib/cx';
import { formatCivilDate, formatDateTime, middayOf } from '@lib/date';
import { DOCUMENT_ICONS, documentTitleKey } from './document-display';
import { DOCUMENTS_PAGE_SIZE, isWithheld, type ClinicalDocument } from './documents-api';
import { SignatureChip } from './SignatureStatus';
import { useSealDetails } from './useSealDetails';
import { useDocumentDownload, type DocumentViewer } from './useDocumentDownload';

interface DocumentRowProps {
  document: ClinicalDocument;
  viewer: DocumentViewer;
  downloading: boolean;
  onDownload: () => void;
  actions?: ReactNode;
}

function DocumentRow({ document, viewer, downloading, onDownload, actions }: DocumentRowProps) {
  const { t } = useTranslation('documents');
  const { kind, verificationCode, issuedAt, revokedAt, revokeReason, doctor, signature } = document;
  const kindName = t(documentTitleKey(document));
  const date = formatDateTime(issuedAt);
  const revoked = revokedAt && revokeReason ? { at: revokedAt, reason: revokeReason } : null;
  const validUntil = document.kind === 'prescription' ? document.validUntil : null;
  const held = viewer === 'patient' && isWithheld(document);
  const seal = useSealDetails(signature);

  return (
    <div className="flex flex-wrap items-start gap-x-3 py-3">
      <IconSlot
        className={cx(
          revoked ? softTones.neutral : softTones.info,
          'size-9 shrink-0 justify-center rounded-full text-base transition-colors duration-(--duration-base)',
        )}
      >
        {DOCUMENT_ICONS[kind]}
      </IconSlot>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={cx(
              'text-sm font-semibold',
              revoked ? 'text-text-secondary line-through' : 'text-text',
            )}
          >
            {kindName}
          </span>
          {revoked ? (
            <StatusChip tone="danger">{t('row.revoked')}</StatusChip>
          ) : (
            <SignatureChip signature={signature} />
          )}
        </p>
        <p className="text-text-secondary flex flex-col text-[0.8125rem] tabular-nums">
          {viewer === 'patient' ? (
            <>
              <span className="text-text font-medium">{doctor.fullName}</span>
              <span>{t('row.issued', { date })}</span>
            </>
          ) : (
            <>
              <span>{t('row.issued', { date })}</span>
              <span>{verificationCode}</span>
            </>
          )}
        </p>
        {validUntil && !revoked && (
          <p className="text-text-secondary text-[0.8125rem] tabular-nums">
            {t('row.validUntil', { date: formatCivilDate(middayOf(validUntil)) })}
          </p>
        )}
        {held && !revoked && <p className="text-text-muted text-[0.8125rem]">{t('row.heldUntilSigned')}</p>}
        {revoked ? null : seal.toggle}
        <Reveal value={revoked} className="[--reveal-gap:--spacing(1)]">
          {({ at, reason }) => (
            <p className="text-danger-text text-[0.8125rem] break-words whitespace-pre-line">
              {t('row.revokedReason', { date: formatCivilDate(at), reason })}
            </p>
          )}
        </Reveal>
      </div>
      <div className="-me-2 flex shrink-0 items-center">
        <IconButton
          label={held ? t('row.downloadHeld', { kind: kindName }) : t('row.download', { kind: kindName })}
          icon={downloading ? <Spinner /> : <LuDownload />}
          aria-busy={downloading || undefined}
          disabled={held || Boolean(revoked)}
          onClick={() => {
            if (!downloading) onDownload();
          }}
        />
        {actions}
      </div>
      {revoked ? null : <div className="basis-full">{seal.panel}</div>}
    </div>
  );
}

export interface DocumentListProps {
  query: UseQueryResult<Page<ClinicalDocument>>;
  viewer: DocumentViewer;
  page: number;
  onPageChange: (page: number) => void;
  empty: string;
  actions?: (document: ClinicalDocument) => ReactNode;
}

export function DocumentList({ query, viewer, page, onPageChange, empty, actions }: DocumentListProps) {
  const { t } = useTranslation('documents');
  const { download, pendingId } = useDocumentDownload(viewer);
  const data = query.data;
  const view = data ? (data.items.length === 0 ? 'empty' : 'list') : 'error';
  const totalPages = data ? Math.max(1, Math.ceil(data.total / DOCUMENTS_PAGE_SIZE)) : 1;

  return (
    <Loaded when={!query.isPending} fallback={<ListSkeleton />}>
      <Swap state={view} sequential>
        {view === 'error' && query.isError && (
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        )}
        {view === 'empty' && <ListMessage>{empty}</ListMessage>}
        {view === 'list' && data && (
          <div className="flex flex-col">
            <AnimatedList
              aria-label={t('section.listLabel')}
              className="divide-border flex flex-col divide-y"
              items={data.items}
              getKey={(document) => document.id}
              renderItem={(document) => (
                <DocumentRow
                  document={document}
                  viewer={viewer}
                  downloading={pendingId === document.id}
                  onDownload={() => download(document)}
                  actions={actions?.(document)}
                />
              )}
            />
            <Reveal value={totalPages} className="border-border border-t pt-2">
              {(pages) => (
                <div className="flex justify-end">
                  <Pagination
                    page={page}
                    totalPages={pages}
                    onPageChange={onPageChange}
                    label={t('section.pagesLabel')}
                  />
                </div>
              )}
            </Reveal>
          </div>
        )}
      </Swap>
    </Loaded>
  );
}
