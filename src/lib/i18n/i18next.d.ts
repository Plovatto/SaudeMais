import 'i18next';
import type common from '@/locales/pt/common.json';
import type errors from '@/locales/pt/errors.json';
import type notifications from '@/locales/pt/notifications.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
      errors: typeof errors;
      notifications: typeof notifications;
    };
  }
}
