import 'i18next';
import type announcements from '@/locales/pt/announcements.json';
import type auth from '@/locales/pt/auth.json';
import type booking from '@/locales/pt/booking.json';
import type bookings from '@/locales/pt/bookings.json';
import type common from '@/locales/pt/common.json';
import type doctorAgenda from '@/locales/pt/doctorAgenda.json';
import type doctorSchedule from '@/locales/pt/doctorSchedule.json';
import type errors from '@/locales/pt/errors.json';
import type errorsPage from '@/locales/pt/errorsPage.json';
import type legal from '@/locales/pt/legal.json';
import type nav from '@/locales/pt/nav.json';
import type notifications from '@/locales/pt/notifications.json';
import type notificationsPage from '@/locales/pt/notificationsPage.json';
import type patientHome from '@/locales/pt/patientHome.json';
import type profile from '@/locales/pt/profile.json';
import type results from '@/locales/pt/results.json';
import type visitTypes from '@/locales/pt/visitTypes.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      announcements: typeof announcements;
      auth: typeof auth;
      booking: typeof booking;
      bookings: typeof bookings;
      common: typeof common;
      doctorAgenda: typeof doctorAgenda;
      doctorSchedule: typeof doctorSchedule;
      errors: typeof errors;
      errorsPage: typeof errorsPage;
      legal: typeof legal;
      nav: typeof nav;
      notifications: typeof notifications;
      notificationsPage: typeof notificationsPage;
      patientHome: typeof patientHome;
      profile: typeof profile;
      results: typeof results;
      visitTypes: typeof visitTypes;
    };
  }
}
