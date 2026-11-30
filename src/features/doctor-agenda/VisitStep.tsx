import { Swap } from '@components/ui';
import type { DoctorAppointment } from '@lib/api/models';
import { DecisionButton, type DecisionState } from './DecisionButton';
import { visitStepOf } from './visit-progress';

interface VisitStepProps extends DecisionState {
  appointment: DoctorAppointment;
}

export function VisitStep({ appointment, ...state }: VisitStepProps) {
  const step = visitStepOf(appointment);
  return (
    <Swap state={step?.key ?? 'none'}>
      {step ? <DecisionButton decision={step} appointment={appointment} size="sm" {...state} /> : null}
    </Swap>
  );
}
