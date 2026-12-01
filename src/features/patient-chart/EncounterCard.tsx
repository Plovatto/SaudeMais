import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  LuCalendarClock,
  LuClipboardPlus,
  LuFileCheck2,
  LuFileText,
  LuFlaskConical,
  LuHeartPulse,
  LuNotebookPen,
  LuStethoscope,
} from 'react-icons/lu';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { bookingStatus } from '@components/bookings/booking-display';
import { Chevron, IconSlot, StatusChip } from '@components/ui';
import { selectableRow, softTones, type SoftTone } from '@components/ui/styles';
import { NOTE_KEYS } from '@constants/visit-record';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import type { Encounter } from './chart-api';
import type { RowSelection } from './ChartCursorList';
import { encounterMeta, encounterTitle } from './encounter-details';

const LOOKS: Record<Encounter['kind'], { icon: IconType; tone: SoftTone }> = {
  appointment: { icon: LuStethoscope, tone: 'info' },
  exam: { icon: LuFlaskConical, tone: 'accent' },
};

function Badge({ icon: Icon, children }: { icon: IconType; children: ReactNode }) {
  return (
    <li className="bg-surface-muted text-text-secondary inline-flex min-h-6 items-center gap-1 rounded-full px-2 text-xs font-medium">
      <IconSlot className="[&_svg]:size-3.5">
        <Icon />
      </IconSlot>
      {children}
    </li>
  );
}

function Badges({ encounter }: { encounter: Encounter }) {
  const { t } = useTranslation('encounters');
  const items: { key: string; icon: IconType; label: string }[] =
    encounter.kind === 'exam'
      ? encounter.result
        ? [{ key: 'result', icon: LuFileCheck2, label: t('card.badges.result') }]
        : []
      : [
          ...(encounter.note && NOTE_KEYS.some((key) => encounter.note?.[key])
            ? [{ key: 'note', icon: LuNotebookPen, label: t('card.badges.note') }]
            : []),
          ...(encounter.examRequests.length > 0
            ? [
                {
                  key: 'exams',
                  icon: LuClipboardPlus,
                  label: t('card.badges.exams', { count: encounter.examRequests.length }),
                },
              ]
            : []),
          ...(encounter.followUp
            ? [{ key: 'followUp', icon: LuCalendarClock, label: t('card.badges.followUp') }]
            : []),
          ...(encounter.documents.length > 0
            ? [
                {
                  key: 'documents',
                  icon: LuFileText,
                  label: t('card.badges.documents', { count: encounter.documents.length }),
                },
              ]
            : []),
          ...(encounter.metrics
            ? [{ key: 'metrics', icon: LuHeartPulse, label: t('card.badges.metrics') }]
            : []),
        ];
  if (items.length === 0) return null;
  return (
    <ul
      aria-label={t('card.records')}
      className="-mt-2 flex flex-wrap gap-1.5 px-4 ps-16 pb-3.5 lg:ps-17 lg:pe-5"
    >
      {items.map(({ key, icon, label }) => (
        <Badge key={key} icon={icon}>
          {label}
        </Badge>
      ))}
    </ul>
  );
}

function Summary({ encounter }: { encounter: Encounter }) {
  const { t } = useTranslation('encounters');
  const { icon: Icon, tone } = LOOKS[encounter.kind];
  return (
    <>
      <span
        aria-hidden
        className={cx(
          softTones[tone],
          'inline-grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-[18px]',
        )}
      >
        <Icon />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-text-muted text-xs">
          {t(`card.${encounter.kind}`)} · <time dateTime={encounter.at}>{formatDateTime(encounter.at)}</time>
        </span>
        <span className="text-text text-sm font-semibold break-words">{encounterTitle(encounter)}</span>
        <span className="text-text-secondary text-sm break-words">{encounterMeta(encounter, t)}</span>
        <Status encounter={encounter} className="mt-1 flex flex-wrap items-center sm:hidden" />
      </span>
    </>
  );
}

function Status({ encounter, className }: { encounter: Encounter; className: string }) {
  const status = bookingStatus({ status: encounter.status, startsAt: encounter.at }, 'doctor');
  return (
    <span className={cx('shrink-0 gap-1.5', className)}>
      <StatusChip tone={status.tone}>{status.label}</StatusChip>
      {encounter.kind === 'appointment' && encounter.attendanceConfirmedAt && (
        <AttendanceBadge confirmedAt={encounter.attendanceConfirmedAt} compact />
      )}
    </span>
  );
}

export function EncounterCard({ encounter, selected, onSelect }: { encounter: Encounter } & RowSelection) {
  return (
    <article className={selectableRow(selected)}>
      <h4>
        <button
          type="button"
          aria-current={selected ? 'true' : undefined}
          onClick={onSelect}
          className="focus-visible:after:outline-focus flex w-full items-start gap-3 px-4 py-3.5 text-start outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 lg:px-5"
        >
          <Summary encounter={encounter} />
          <Status encounter={encounter} className="flex flex-col items-end max-sm:hidden" />
          <Chevron className="mt-0.5" />
        </button>
      </h4>
      <Badges encounter={encounter} />
    </article>
  );
}
