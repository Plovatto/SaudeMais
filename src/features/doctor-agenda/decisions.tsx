import type { ReactNode } from 'react';
import { LuCircleCheck, LuCircleCheckBig, LuDoorOpen, LuPlay, LuUndo2, LuUserX } from 'react-icons/lu';
import type { ButtonProps } from '@components/ui';
import type { DoctorAppointment } from '@lib/api/models';
import { doctorApi, type CompletionInput } from './doctor-api';

export interface Decision {
  flag: Exclude<keyof DoctorAppointment['actions'], 'canCancel'>;
  key: 'confirm' | 'complete' | 'noShow' | 'arrive' | 'start' | 'undoArrival';
  variant: ButtonProps['variant'];
  icon: ReactNode;
  send: (appointment: DoctorAppointment, completion: CompletionInput) => Promise<unknown>;
  recordsMetrics?: true;
  confirmation?: 'noShow';
}

export const CONFIRM: Decision = {
  flag: 'canConfirm',
  key: 'confirm',
  variant: 'success-outline',
  icon: <LuCircleCheck />,
  send: doctorApi.confirm,
};

export const COMPLETE: Decision = {
  flag: 'canComplete',
  key: 'complete',
  variant: 'success-outline',
  icon: <LuCircleCheckBig />,
  send: doctorApi.complete,
  recordsMetrics: true,
};

export const NO_SHOW: Decision = {
  flag: 'canNoShow',
  key: 'noShow',
  variant: 'danger-outline',
  icon: <LuUserX />,
  send: doctorApi.noShow,
  confirmation: 'noShow',
};

export const ARRIVE: Decision = {
  flag: 'canMarkArrival',
  key: 'arrive',
  variant: 'success-outline',
  icon: <LuDoorOpen />,
  send: doctorApi.arrive,
};

export const START: Decision = {
  flag: 'canStart',
  key: 'start',
  variant: 'primary',
  icon: <LuPlay />,
  send: doctorApi.start,
};

export const UNDO_ARRIVAL: Decision = {
  flag: 'canUndoArrival',
  key: 'undoArrival',
  variant: 'secondary',
  icon: <LuUndo2 />,
  send: doctorApi.undoArrival,
};

export const VISIT_STEPS: readonly Decision[] = [ARRIVE, START];

export const DECISIONS: readonly Decision[] = [ARRIVE, START, CONFIRM, COMPLETE, NO_SHOW, UNDO_ARRIVAL];
