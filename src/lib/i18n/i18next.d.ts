import 'i18next';
import type auth from '@/locales/pt/auth.json';
import type common from '@/locales/pt/common.json';
import type doctorAgenda from '@/locales/pt/doctorAgenda.json';
import type doctorSchedule from '@/locales/pt/doctorSchedule.json';
import type errors from '@/locales/pt/errors.json';
import type errorsPage from '@/locales/pt/errorsPage.json';
import type legal from '@/locales/pt/legal.json';
import type nav from '@/locales/pt/nav.json';
import type notifications from '@/locales/pt/notifications.json';
import type visitTypes from '@/locales/pt/visitTypes.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      auth: typeof auth;
      common: typeof common;
      doctorAgenda: typeof doctorAgenda;
      doctorSchedule: typeof doctorSchedule;
      errors: typeof errors;
      errorsPage: typeof errorsPage;
      legal: typeof legal;
      nav: typeof nav;
      notifications: typeof notifications;
      visitTypes: typeof visitTypes;
    };
  }
}
