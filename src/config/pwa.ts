import { PUBLIC_PAGE } from './site';
import { areaPagePath, BOOK_APPOINTMENT_PATH, BOOKINGS_PAGE, MY_HEALTH_PAGE } from '../constants/area-paths';

const patientPath = (page: string) => areaPagePath('patient', page);

export const MANIFEST_ID = '/';

export const MANIFEST_SCOPE = '/';

export const START_URL_PATH = PUBLIC_PAGE.login;

export const START_URL_QUERY = '?source=pwa';

export const PWA_SHORTCUTS = [
  { page: 'bookAppointment', path: patientPath(BOOK_APPOINTMENT_PATH) },
  { page: 'bookings', path: patientPath(BOOKINGS_PAGE) },
  { page: 'myHealth', path: patientPath(MY_HEALTH_PAGE) },
] as const;

export const PWA_ICON = { src: '/icon-192.png', sizes: '192x192', type: 'image/png' } as const;
