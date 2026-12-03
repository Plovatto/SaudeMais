import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuFlaskConical, LuStethoscope } from 'react-icons/lu';
import { bookingStatus } from '@components/bookings/booking-display';
import { DateTile } from '@components/bookings/DateTile';
import { Chevron, StatusChip } from '@components/ui';
import { selectableRow, softTones, type SoftTone } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { formatTime } from '@lib/date';
import type { Encounter } from './chart-api';
import type { RowSelection } from './ChartCursorList';
import { encounterMeta, encounterTitle } from './encounter-details';

const LOOKS: Record<Encounter['kind'], { icon: IconType; tone: SoftTone }> = {
  appointment: { icon: LuStethoscope, tone: 'info' },
  exam: { icon: LuFlaskConical, tone: 'accent' },
};

function Summary({ encounter }: { encounter: Encounter }) {
  const { t } = useTranslation('encounters');
  const { icon: Icon, tone } = LOOKS[encounter.kind];
  return (
    <>
      <DateTile startsAt={encounter.at} />
      <span className="flex min-w-0 flex-1 flex-col gap-1 self-center">
        <span className="text-text text-sm font-semibold break-words">{encounterTitle(encounter)}</span>
        <span className="text-text-secondary flex min-w-0 flex-wrap items-center gap-x-1.5 text-[0.8125rem]">
          <span
            className={cx(
              softTones[tone],
              'inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[0.6875rem] font-semibold [&_svg]:size-3',
            )}
          >
            <Icon aria-hidden />
            {t(`card.${encounter.kind}`)}
          </span>
          <time dateTime={encounter.at} className="tabular-nums">
            {formatTime(encounter.at)}
          </time>
          <span aria-hidden>·</span>
          <span className="min-w-0 break-words">{encounterMeta(encounter, t)}</span>
        </span>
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
          className="focus-visible:after:outline-focus flex w-full items-start gap-3.5 px-4 py-3.5 text-start outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 lg:px-5"
        >
          <Summary encounter={encounter} />
          <Status encounter={encounter} className="flex flex-col items-end self-center max-sm:hidden" />
          <Chevron className="self-center" />
        </button>
      </h4>
    </article>
  );
}
