import type { IconType } from 'react-icons';
import { LuCalendarHeart, LuCalendarOff, LuWrench } from 'react-icons/lu';
import type { SoftTone } from '@components/ui/styles';
import { formatDate } from '@lib/date';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

export type ClosureKind = 'holiday' | 'maintenance' | 'other';

export const CLOSURE_KINDS = ['holiday', 'maintenance', 'other'] as const satisfies readonly ClosureKind[];

const kindLabel = (kind: ClosureKind) => i18n.t(`closures:kind.${kind}`);

const kindEntry = (kind: ClosureKind, tone: SoftTone, icon: IconType) =>
  liveLabels({ tone, icon }, ['label'], () => kindLabel(kind));

export const CLOSURE_KIND_DISPLAY: Record<ClosureKind, { label: string; tone: SoftTone; icon: IconType }> = {
  holiday: kindEntry('holiday', 'accent', LuCalendarHeart),
  maintenance: kindEntry('maintenance', 'warning', LuWrench),
  other: kindEntry('other', 'neutral', LuCalendarOff),
};

export const CLOSURE_KIND_OPTIONS = CLOSURE_KINDS.map((value) =>
  liveLabels({ value }, ['label'], () => kindLabel(value)),
);

export function closurePeriod(startsOn: string, endsOn: string): string {
  if (startsOn === endsOn) return formatDate(startsOn);
  const sameYear = startsOn.slice(0, 4) === endsOn.slice(0, 4);
  return i18n.t('closures:period', {
    from: formatDate(startsOn, { year: !sameYear }),
    to: formatDate(endsOn),
  });
}
