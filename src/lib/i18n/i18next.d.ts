import 'i18next';
import type common from '@/locales/pt/common.json';
import type doctorAgenda from '@/locales/pt/doctorAgenda.json';
import type doctorSchedule from '@/locales/pt/doctorSchedule.json';
import type errors from '@/locales/pt/errors.json';
import type notifications from '@/locales/pt/notifications.json';
import type visitTypes from '@/locales/pt/visitTypes.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
      doctorAgenda: typeof doctorAgenda;
      doctorSchedule: typeof doctorSchedule;
      errors: typeof errors;
      notifications: typeof notifications;
      visitTypes: typeof visitTypes;
    };
  }
}
