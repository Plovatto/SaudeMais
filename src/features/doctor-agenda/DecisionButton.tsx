import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, type ButtonProps } from '@components/ui';
import type { DoctorAppointment } from '@lib/api/models';
import { formatDateTime } from '@lib/date';
import type { Decision } from './decisions';

export interface DecisionState {
  pending: Decision | null;
  busy: boolean;
  onDecide: (decision: Decision, appointment: DoctorAppointment) => void;
}

export function ActionTarget({ appointment }: { appointment: DoctorAppointment }) {
  return (
    <span className="sr-only">
      : {appointment.patient.fullName}, {formatDateTime(appointment.startsAt)}
    </span>
  );
}

export interface DecisionButtonProps extends DecisionState, Pick<ButtonProps, 'variant' | 'size'> {
  decision: Decision;
  appointment: DoctorAppointment;
  icon?: ReactNode;
}

export function DecisionButton({
  decision,
  appointment,
  pending,
  busy,
  onDecide,
  variant = decision.variant,
  size,
  icon = decision.icon,
}: DecisionButtonProps) {
  const { t } = useTranslation('doctorAgenda');
  if (!appointment.actions[decision.flag]) return null;
  return (
    <Button
      variant={variant}
      size={size}
      icon={icon}
      loading={pending === decision}
      disabled={busy && pending !== decision}
      loadingLabel={t(`decisions.${decision.key}.loading`)}
      onClick={() => onDecide(decision, appointment)}
    >
      {t(`decisions.${decision.key}.label`)}
      <ActionTarget appointment={appointment} />
    </Button>
  );
}
