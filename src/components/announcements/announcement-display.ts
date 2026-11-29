import type { IconType } from 'react-icons';
import { LuInfo, LuOctagonAlert, LuTriangleAlert } from 'react-icons/lu';
import type { SoftTone } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import { listFormat } from '@lib/intl';

export type AnnouncementSeverity = 'info' | 'warning' | 'critical';

export const ANNOUNCEMENT_SEVERITIES: Record<
  AnnouncementSeverity,
  { label: string; tone: SoftTone; icon: IconType }
> = {
  info: { label: 'Informativo', tone: 'info', icon: LuInfo },
  warning: { label: 'Atenção', tone: 'warning', icon: LuTriangleAlert },
  critical: { label: 'Crítico', tone: 'danger', icon: LuOctagonAlert },
};

export const SEVERITY_OPTIONS = (Object.keys(ANNOUNCEMENT_SEVERITIES) as AnnouncementSeverity[]).map(
  (value) => ({ value, label: ANNOUNCEMENT_SEVERITIES[value].label }),
);

export const AUDIENCE_OPTIONS = [
  { value: 'patient', label: 'Pacientes' },
  { value: 'doctor', label: 'Médicos' },
  { value: 'admin', label: 'Administradores' },
] as const satisfies readonly { value: Role; label: string }[];

const audienceList = listFormat({ style: 'long', type: 'conjunction' });

export function audienceText(roles: readonly Role[]): string {
  const names = AUDIENCE_OPTIONS.filter((option) => roles.includes(option.value)).map((option) =>
    option.label.toLowerCase(),
  );
  const text = audienceList().format(names);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
