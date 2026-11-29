import type { IconType } from 'react-icons';
import { LuInfo, LuOctagonAlert, LuTriangleAlert } from 'react-icons/lu';
import type { SoftTone } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import { i18n } from '@lib/i18n';
import { listFormat } from '@lib/intl';
import { liveLabels } from '@lib/live-labels';

export type AnnouncementSeverity = 'info' | 'warning' | 'critical';

const SEVERITIES = ['info', 'warning', 'critical'] as const satisfies readonly AnnouncementSeverity[];

const severityLabel = (severity: AnnouncementSeverity) => i18n.t(`announcements:severity.${severity}`);

const severityEntry = (severity: AnnouncementSeverity, tone: SoftTone, icon: IconType) =>
  liveLabels({ tone, icon }, ['label'], () => severityLabel(severity));

export const ANNOUNCEMENT_SEVERITIES: Record<
  AnnouncementSeverity,
  { label: string; tone: SoftTone; icon: IconType }
> = {
  info: severityEntry('info', 'info', LuInfo),
  warning: severityEntry('warning', 'warning', LuTriangleAlert),
  critical: severityEntry('critical', 'danger', LuOctagonAlert),
};

export const SEVERITY_OPTIONS = SEVERITIES.map((value) =>
  liveLabels({ value }, ['label'], () => severityLabel(value)),
);

const AUDIENCES = ['patient', 'doctor', 'admin'] as const satisfies readonly Role[];

export const AUDIENCE_OPTIONS = AUDIENCES.map((value) =>
  liveLabels({ value }, ['label'], () => i18n.t(`announcements:audience.${value}`)),
);

const audienceList = listFormat({ style: 'long', type: 'conjunction' });

export function audienceText(roles: readonly Role[]): string {
  const names = AUDIENCE_OPTIONS.filter((option) => roles.includes(option.value)).map((option) =>
    option.label.toLowerCase(),
  );
  const text = audienceList().format(names);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
