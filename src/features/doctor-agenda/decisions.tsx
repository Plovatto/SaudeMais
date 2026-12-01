import type { ReactNode } from 'react';
import { LuCircleCheck, LuCircleCheckBig, LuUserX } from 'react-icons/lu';
import type { ButtonProps } from '@components/ui';
import type { DoctorAppointment } from '@lib/api/models';
import { doctorApi, type CompletionInput } from './doctor-api';

export interface Decision {
  flag: Exclude<keyof DoctorAppointment['actions'], 'canCancel'>;
  key: 'confirm' | 'complete' | 'noShow';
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

export const DECISIONS: readonly Decision[] = [CONFIRM, COMPLETE, NO_SHOW];
