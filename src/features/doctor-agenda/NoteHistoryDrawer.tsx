import { useQuery } from '@tanstack/react-query';
import { useId, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import {
  detailsReveal,
  Drawer,
  DrawerBody,
  IconSlot,
  QueryError,
  Skeleton,
  StatusChip,
  Swap,
} from '@components/ui';
import { overline } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import { queryState } from '@lib/query-state';
import { noteHistoryQuery, type NoteHistory } from './doctor-api';
import { AddendaList, NoteTextList } from './NoteSections';

type Version = NoteHistory['versions'][number];

function VersionItem({ version, current }: { version: Version; current: boolean }) {
  const { t } = useTranslation('visitAssessment');
  return (
    <details open={current} className={cx('group border-border rounded-tile border', detailsReveal)}>
      <summary className="rounded-tile flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-text flex flex-wrap items-center gap-2 text-sm font-semibold">
            {t('history.version', { version: version.version })}
            {current && <StatusChip tone="info">{t('history.current')}</StatusChip>}
          </span>
          <span className="text-text-secondary text-xs tabular-nums">
            {t('history.byOn', { author: version.author.fullName, date: formatDateTime(version.createdAt) })}
          </span>
        </span>
        <IconSlot className="text-text-secondary text-lg transition-transform duration-(--duration-base) ease-in-out group-open:rotate-180">
          <LuChevronDown />
        </IconSlot>
      </summary>
      <div className="px-4 pb-4">
        <NoteTextList note={version} />
      </div>
    </details>
  );
}

function HistoryBody({ history }: { history: NoteHistory }) {
  const { t } = useTranslation('visitAssessment');
  const versionsId = useId();
  const addendaId = useId();
  return (
    <div className="flex flex-col gap-6">
      <p className="text-text-secondary text-sm">{t('history.description')}</p>
      <section aria-labelledby={versionsId} className="flex flex-col gap-2.5">
        <h3 id={versionsId} className={overline}>
          {t('history.versions')}
        </h3>
        <ul data-cascade className="flex flex-col gap-2.5">
          {history.versions.map((version, index) => (
            <li key={version.version}>
              <VersionItem version={version} current={index === 0} />
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby={addendaId} className="flex flex-col gap-2.5">
        <h3 id={addendaId} className={overline}>
          {t('history.addenda')}
        </h3>
        {history.addenda.length > 0 ? (
          <AddendaList addenda={history.addenda} heading={false} />
        ) : (
          <p className="text-text-secondary text-sm">{t('history.noAddenda')}</p>
        )}
      </section>
    </div>
  );
}

function HistoryContent({ appointmentId }: { appointmentId: string }) {
  const { t } = useTranslation('visitAssessment');
  const query = useQuery(noteHistoryQuery(appointmentId));
  const state = queryState(query, query.data);
  return (
    <div aria-busy={query.isPending} aria-live="polite">
      <Swap state={state}>
        {query.data ? (
          <HistoryBody history={query.data} />
        ) : query.isError ? (
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <div className="flex flex-col gap-2.5">
            <span className="sr-only">{t('history.loading')}</span>
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        )}
      </Swap>
    </div>
  );
}

export interface NoteHistoryDrawerProps {
  appointmentId: string;
  open: boolean;
  onClose: () => void;
  fallbackFocus?: RefObject<HTMLElement | null>;
}

export function NoteHistoryDrawer({ appointmentId, open, onClose, fallbackFocus }: NoteHistoryDrawerProps) {
  const { t } = useTranslation('visitAssessment');
  return (
    <Drawer open={open} onClose={onClose} title={t('history.title')} fallbackFocus={fallbackFocus}>
      <DrawerBody>{open && <HistoryContent appointmentId={appointmentId} />}</DrawerBody>
    </Drawer>
  );
}
