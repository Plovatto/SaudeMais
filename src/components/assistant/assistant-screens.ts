import { generatePath, matchPath } from 'react-router';
import { ADMIN_USERS_PATH, adminUserUrl } from '@constants/admin-users';
import {
  areas,
  BOOK_APPOINTMENT_PATH,
  BOOK_EXAM_PATH,
  MY_HEALTH_PAGE,
  notificationsUrl,
  NOTIFICATIONS_PATH,
  pageUrl,
  type Role,
} from '@constants/areas';
import type { AssistantScreen } from './assistant-types';

type AreaScreen = Exclude<AssistantScreen, 'notifications' | 'admin.user'>;

const AREA_SCREENS: Record<AreaScreen, { role: Role; path: string }> = {
  'patient.home': { role: 'patient', path: '' },
  'patient.bookings': { role: 'patient', path: 'agendamentos' },
  'patient.new-appointment': { role: 'patient', path: BOOK_APPOINTMENT_PATH },
  'patient.new-exam': { role: 'patient', path: BOOK_EXAM_PATH },
  'patient.health': { role: 'patient', path: MY_HEALTH_PAGE },
  'patient.profile': { role: 'patient', path: 'perfil' },
  'patient.reschedule-appointment': { role: 'patient', path: 'consultas/:id/reagendar' },
  'patient.reschedule-exam': { role: 'patient', path: 'exames/:id/reagendar' },
  'patient.exam-result': { role: 'patient', path: 'exames/:id/resultado' },
  'doctor.home': { role: 'doctor', path: '' },
  'doctor.agenda': { role: 'doctor', path: 'agenda' },
  'doctor.availability': { role: 'doctor', path: 'disponibilidade' },
  'doctor.profile': { role: 'doctor', path: 'perfil' },
  'doctor.patient': { role: 'doctor', path: 'pacientes/:id/*' },
  'admin.home': { role: 'admin', path: '' },
  'admin.users': { role: 'admin', path: 'usuarios' },
  'admin.reports': { role: 'admin', path: 'relatorios' },
  'admin.settings': { role: 'admin', path: 'configuracoes/*' },
  'admin.audit': { role: 'admin', path: 'auditoria' },
  'admin.profile': { role: 'admin', path: 'perfil' },
};

const ENTRIES = Object.entries(AREA_SCREENS) as [AreaScreen, (typeof AREA_SCREENS)[AreaScreen]][];

const patternOf = ({ role, path }: { role: Role; path: string }) => pageUrl(areas[role], { path });

export function screenUrl(
  screen: AssistantScreen,
  params: Record<string, string> = {},
  role: Role = 'patient',
): string | undefined {
  if (screen === 'notifications') return notificationsUrl(role);
  if (screen === 'admin.user') return params.id ? adminUserUrl(params.id) : ADMIN_USERS_PATH;
  const target = AREA_SCREENS[screen];
  try {
    return generatePath(patternOf(target), params);
  } catch {
    return undefined;
  }
}

export function screenOf(pathname: string): AssistantScreen | undefined {
  if (pathname === NOTIFICATIONS_PATH) return 'notifications';
  return ENTRIES.find(([, target]) => matchPath({ path: patternOf(target), end: true }, pathname))?.[0];
}
