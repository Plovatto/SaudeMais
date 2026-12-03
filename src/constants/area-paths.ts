import type { Role } from './roles';

export const AREA_BASES: Record<Role, string> = {
  patient: '/paciente',
  doctor: '/medico',
  admin: '/admin',
};

export const BOOKINGS_PAGE = 'agendamentos';

export const BOOK_APPOINTMENT_PATH = 'consultas/nova';

export const MY_HEALTH_PAGE = 'saude';

export const AREA_PARAM = 'perfil';

export const NOTIFICATIONS_PATH = '/notificacoes';

export const areaPagePath = (role: Role, page: string) => `${AREA_BASES[role]}/${page}`;

export const areaSlug = (role: Role) => AREA_BASES[role].slice(1);

export const notificationsUrl = (role: Role) => `${NOTIFICATIONS_PATH}?${AREA_PARAM}=${areaSlug(role)}`;
