import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  LuCalendarClock,
  LuChevronDown,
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
import { Collapse, IconSlot, StatusChip } from '@components/ui';
import { softTones, type SoftTone } from '@components/ui/styles';
import { NOTE_KEYS } from '@constants/visit-record';
import { visitTypeLabels } from '@constants/visit-types';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import type { Encounter, EncounterOf } from './chart-api';
import { hasDetails } from './encounter-details';
import { EncounterDetails } from './EncounterDetails';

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
  const title =
    encounter.kind === 'appointment'
      ? `${encounter.specialty.name} · ${visitTypeLabels[encounter.visitType]}`
      : encounter.examType.name;
  const meta =
    encounter.kind === 'appointment'
      ? encounter.own
        ? t('card.withYou')
        : encounter.doctor.fullName
      : encounter.unit.name;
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
        <span className="text-text text-sm font-semibold break-words">{title}</span>
        <span className="text-text-secondary text-sm break-words">{meta}</span>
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

const row = 'flex w-full items-start gap-3 px-4 py-3.5 text-start lg:px-5';

function ExpandableEncounter({ encounter }: { encounter: EncounterOf<'appointment'> }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <article>
      <h4>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => setOpen((current) => !current)}
          className={cx(
            row,
            'can-hover:bg-surface-muted focus-visible:outline-focus transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:-outline-offset-2',
          )}
        >
          <Summary encounter={encounter} />
          <Status encounter={encounter} className="flex flex-col items-end max-sm:hidden" />
          <IconSlot
            className={cx(
              'text-text-secondary mt-0.5 text-lg motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-in-out',
              open && 'rotate-180',
            )}
          >
            <LuChevronDown />
          </IconSlot>
        </button>
      </h4>
      <Collapse open={!open}>
        <Badges encounter={encounter} />
      </Collapse>
      <Collapse id={id} open={open} className="px-4 pb-4 lg:ps-17 lg:pe-5">
        <EncounterDetails encounter={encounter} />
      </Collapse>
    </article>
  );
}

export function EncounterCard({ encounter }: { encounter: Encounter }) {
  if (encounter.kind === 'appointment' && hasDetails(encounter))
    return <ExpandableEncounter encounter={encounter} />;
  return (
    <article>
      <h4 className={row}>
        <Summary encounter={encounter} />
        <Status encounter={encounter} className="flex flex-col items-end max-sm:hidden" />
        <span aria-hidden className="size-[1.125rem] shrink-0" />
      </h4>
      <Badges encounter={encounter} />
    </article>
  );
}
