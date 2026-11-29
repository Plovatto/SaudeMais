import 'i18next';
import type adminHome from '@/locales/pt/adminHome.json';
import type adminSettings from '@/locales/pt/adminSettings.json';
import type adminUsers from '@/locales/pt/adminUsers.json';
import type announcements from '@/locales/pt/announcements.json';
import type attendance from '@/locales/pt/attendance.json';
import type audit from '@/locales/pt/audit.json';
import type auth from '@/locales/pt/auth.json';
import type booking from '@/locales/pt/booking.json';
import type bookings from '@/locales/pt/bookings.json';
import type closures from '@/locales/pt/closures.json';
import type common from '@/locales/pt/common.json';
import type doctorAgenda from '@/locales/pt/doctorAgenda.json';
import type doctorInsights from '@/locales/pt/doctorInsights.json';
import type doctorSchedule from '@/locales/pt/doctorSchedule.json';
import type documents from '@/locales/pt/documents.json';
import type errors from '@/locales/pt/errors.json';
import type errorsPage from '@/locales/pt/errorsPage.json';
import type legal from '@/locales/pt/legal.json';
import type nav from '@/locales/pt/nav.json';
import type notifications from '@/locales/pt/notifications.json';
import type notificationsPage from '@/locales/pt/notificationsPage.json';
import type patientChart from '@/locales/pt/patientChart.json';
import type patientHome from '@/locales/pt/patientHome.json';
import type privacy from '@/locales/pt/privacy.json';
import type profile from '@/locales/pt/profile.json';
import type ratings from '@/locales/pt/ratings.json';
import type reports from '@/locales/pt/reports.json';
import type results from '@/locales/pt/results.json';
import type seo from '@/locales/pt/seo.json';
import type visitTypes from '@/locales/pt/visitTypes.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      adminHome: typeof adminHome;
      adminSettings: typeof adminSettings;
      adminUsers: typeof adminUsers;
      announcements: typeof announcements;
      attendance: typeof attendance;
      audit: typeof audit;
      auth: typeof auth;
      booking: typeof booking;
      bookings: typeof bookings;
      closures: typeof closures;
      common: typeof common;
      doctorAgenda: typeof doctorAgenda;
      doctorInsights: typeof doctorInsights;
      doctorSchedule: typeof doctorSchedule;
      documents: typeof documents;
      errors: typeof errors;
      errorsPage: typeof errorsPage;
      legal: typeof legal;
      nav: typeof nav;
      notifications: typeof notifications;
      notificationsPage: typeof notificationsPage;
      patientChart: typeof patientChart;
      patientHome: typeof patientHome;
      privacy: typeof privacy;
      profile: typeof profile;
      ratings: typeof ratings;
      reports: typeof reports;
      results: typeof results;
      seo: typeof seo;
      visitTypes: typeof visitTypes;
    };
  }
}
