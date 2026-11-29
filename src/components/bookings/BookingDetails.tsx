import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuTriangleAlert } from 'react-icons/lu';
import { StatusChip } from '@components/ui';
import type { Role } from '@constants/areas';
import type { PatientBooking } from '@lib/api/models';
import { formatDateTime } from '@lib/date';
import { cancellerText } from '@lib/messages/notifications';
import { formatPhone } from '@lib/phone';

type Cancellation = NonNullable<PatientBooking['cancellation']>;

export function Note({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-surface-muted rounded-field flex flex-col gap-1 px-3 py-2.5">
      <dt className="text-text-secondary text-xs font-semibold">{label}</dt>
      <dd className="text-text break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

export function CancellationNote({ cancellation, viewer }: { cancellation: Cancellation; viewer: Role }) {
  const { t } = useTranslation('bookings');
  const by = cancellation.byRole === viewer ? t('note.byYou') : cancellerText(cancellation.byRole);
  return (
    <Note label={t('note.cancelledBy', { by, when: formatDateTime(cancellation.cancelledAt) })}>
      {cancellation.reason ? t('note.reason', { reason: cancellation.reason }) : t('note.noReason')}
      {cancellation.late && (
        <StatusChip tone="warning" icon={<LuTriangleAlert />} className="mt-2 flex w-fit">
          {t('note.late')}
        </StatusChip>
      )}
    </Note>
  );
}

export function PhoneLink({ phone, plain = false }: { phone: string; plain?: boolean }) {
  return (
    <a
      href={`tel:${phone}`}
      className={plain ? 'tabular-nums' : 'text-role-text font-medium underline underline-offset-2'}
    >
      {formatPhone(phone)}
    </a>
  );
}
