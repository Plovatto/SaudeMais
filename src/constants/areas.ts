import type { ParseKeys } from 'i18next';
import type { IconType } from 'react-icons';
import {
  LuCalendarCheck,
  LuCalendarDays,
  LuClipboardList,
  LuClock,
  LuFlaskConical,
  LuHeart,
  LuHeartPulse,
  LuHistory,
  LuLayoutDashboard,
  LuPlus,
  LuShieldCheck,
  LuSlidersHorizontal,
  LuStethoscope,
  LuTrendingUp,
  LuUsers,
} from 'react-icons/lu';
import { generatePath, matchPath } from 'react-router';
import { i18n } from '@lib/i18n';
import type { Role } from './roles';

export { DEFAULT_ROLE, type Role } from './roles';

export type NavBadge = 'patient-upcoming' | 'doctor-pending';

export type NavKey = ParseKeys<'nav'>;

export interface AreaPage {
  path: string;
  title: NavKey;
  crumb?: NavKey;
  parent?: string;
  flow?: boolean;
  nav?: { label: NavKey; short?: NavKey; icon: IconType; badge?: NavBadge };
}

export interface Area {
  role: Role;
  base: string;
  readonly label: string;
  readonly title: string;
  readonly description: string;
  icon: IconType;
  pages: readonly AreaPage[];
  tabs: readonly string[];
  fab?: { path: string; label: NavKey; icon: IconType };
}

type AreaFields = Omit<Area, 'role' | 'label' | 'title' | 'description'>;

function defineArea(role: Role, fields: AreaFields): Area {
  return {
    role,
    ...fields,
    get label() {
      return i18n.t(`nav:roles.${role}.label`);
    },
    get title() {
      return i18n.t(`nav:roles.${role}.title`);
    },
    get description() {
      return i18n.t(`nav:roles.${role}.description`);
    },
  };
}

const PROFILE = 'perfil';
export const BOOK_APPOINTMENT_PATH = 'consultas/nova';
export const BOOK_EXAM_PATH = 'exames/novo';
export const MY_HEALTH_PAGE = 'saude';

const profilePage: AreaPage = { path: PROFILE, title: 'pages.profile' };

export const areas: Record<Role, Area> = {
  patient: defineArea('patient', {
    base: '/paciente',
    icon: LuHeartPulse,
    pages: [
      { path: '', title: 'pages.home', nav: { label: 'pages.home', icon: LuHeart } },
      {
        path: 'agendamentos',
        title: 'pages.bookings',
        parent: '',
        nav: {
          label: 'pages.bookings',
          short: 'pages.bookingsShort',
          icon: LuCalendarCheck,
          badge: 'patient-upcoming',
        },
      },
      {
        path: BOOK_APPOINTMENT_PATH,
        title: 'pages.bookAppointment',
        parent: '',
        flow: true,
        nav: { label: 'pages.bookAppointment', icon: LuStethoscope },
      },
      {
        path: BOOK_EXAM_PATH,
        title: 'pages.bookExam',
        parent: '',
        flow: true,
        nav: { label: 'pages.bookExam', icon: LuFlaskConical },
      },
      {
        path: MY_HEALTH_PAGE,
        title: 'pages.myHealth',
        parent: '',
        nav: { label: 'pages.myHealth', short: 'pages.myHealthShort', icon: LuClipboardList },
      },
      profilePage,
      {
        path: 'consultas/:id/reagendar',
        title: 'pages.rescheduleAppointment',
        crumb: 'pages.reschedule',
        parent: 'agendamentos',
        flow: true,
      },
      {
        path: 'exames/:id/reagendar',
        title: 'pages.rescheduleExam',
        crumb: 'pages.reschedule',
        parent: 'agendamentos',
        flow: true,
      },
      { path: 'exames/:id/resultado', title: 'pages.examResult', parent: 'agendamentos' },
    ],
    tabs: ['', 'agendamentos'],
    fab: { path: BOOK_APPOINTMENT_PATH, label: 'pages.bookAppointment', icon: LuPlus },
  }),
  doctor: defineArea('doctor', {
    base: '/medico',
    icon: LuStethoscope,
    pages: [
      { path: '', title: 'pages.home', nav: { label: 'pages.home', icon: LuHeart } },
      {
        path: 'agenda',
        title: 'pages.agenda',
        parent: '',
        nav: { label: 'pages.agenda', icon: LuCalendarDays, badge: 'doctor-pending' },
      },
      {
        path: 'disponibilidade',
        title: 'pages.availability',
        parent: '',
        nav: { label: 'pages.availability', short: 'pages.availabilityShort', icon: LuClock },
      },
      profilePage,
      { path: 'indicadores', title: 'pages.indicators', parent: '' },
      { path: 'pacientes/:id/*', title: 'pages.patientChart', parent: 'agenda' },
    ],
    tabs: ['', 'agenda'],
    fab: { path: 'disponibilidade', label: 'pages.availability', icon: LuClock },
  }),
  admin: defineArea('admin', {
    base: '/admin',
    icon: LuShieldCheck,
    pages: [
      { path: '', title: 'pages.dashboard', nav: { label: 'pages.dashboard', icon: LuLayoutDashboard } },
      { path: 'usuarios', title: 'pages.users', parent: '', nav: { label: 'pages.users', icon: LuUsers } },
      {
        path: 'relatorios',
        title: 'pages.reports',
        parent: '',
        nav: { label: 'pages.reports', icon: LuTrendingUp },
      },
      {
        path: 'configuracoes/*',
        title: 'pages.settings',
        parent: '',
        nav: { label: 'pages.settings', short: 'pages.settingsShort', icon: LuSlidersHorizontal },
      },
      { path: 'auditoria', title: 'pages.audit', parent: '', nav: { label: 'pages.audit', icon: LuHistory } },
      profilePage,
    ],
    tabs: ['', 'usuarios', 'relatorios', 'configuracoes/*'],
  }),
};

export function pageUrl(area: Area, page: Pick<AreaPage, 'path'>): string {
  const path = page.path.replace(/\/\*$/, '');
  return path ? `${area.base}/${path}` : area.base;
}

const findPage = (area: Area, path: string) => area.pages.find((page) => page.path === path);

const patternOf = (area: Area, page: AreaPage) => (page.path ? `${area.base}/${page.path}` : area.base);

const matchOf = (area: Area, page: AreaPage, pathname: string) =>
  matchPath({ path: patternOf(area, page), end: true }, pathname);

export function currentPage(area: Area, pathname: string): AreaPage | undefined {
  return area.pages.find((page) => matchOf(area, page, pathname) !== null);
}

export function parentLink(area: Area, pathname: string): { label: NavKey; to: string } | undefined {
  const page = currentPage(area, pathname);
  const parent = page?.parent === undefined ? undefined : findPage(area, page.parent);
  if (!page || !parent) return undefined;
  return {
    label: parent.nav?.label ?? parent.title,
    to: generatePath(
      patternOf(area, parent).replace(/\/\*$/, ''),
      matchOf(area, page, pathname)?.params ?? {},
    ),
  };
}

export type NavDirection = 'forward' | 'back';

const isDetail = (page: AreaPage) =>
  page.parent !== undefined && (page.nav === undefined || page.flow === true);

const opens = (from: AreaPage, to: AreaPage) =>
  (isDetail(to) && to.parent === from.path) || (to.flow === true && from.flow !== true);

export function navDirection(from: AreaPage | undefined, to: AreaPage | undefined): NavDirection | undefined {
  if (!from || !to || from === to) return undefined;
  if (opens(from, to)) return 'forward';
  if (opens(to, from)) return 'back';
  return undefined;
}

type NavState = 'page' | 'section' | undefined;

export function navState(area: Area, navPath: string, pathname: string): NavState {
  let page = currentPage(area, pathname);
  let exact = true;
  while (page) {
    if (page.path === navPath) return exact && pathname === pageUrl(area, page) ? 'page' : 'section';
    if (page.parent === undefined || page.nav) return undefined;
    page = findPage(area, page.parent);
    exact = false;
  }
  return undefined;
}

export const profileUrl = (role: Role) => `${areas[role].base}/${PROFILE}`;

export const AREA_PARAM = 'perfil';

export const NOTIFICATIONS_PATH = '/notificacoes';

export const areaSlug = (role: Role) => areas[role].base.slice(1);

export function roleFromSlug(slug: string | null): Role | undefined {
  return Object.values(areas).find(({ role }) => areaSlug(role) === slug)?.role;
}

export const notificationsUrl = (role: Role) => `${NOTIFICATIONS_PATH}?${AREA_PARAM}=${areaSlug(role)}`;

export const PATIENT_BOOKINGS_PATH = `${areas.patient.base}/agendamentos`;

export const MY_HEALTH_PATH = `${areas.patient.base}/${MY_HEALTH_PAGE}`;

export const PAGE_PARAM = 'pagina';

export const TAB_PARAM = 'aba';

export const PATIENT_PAST_PATH = `${PATIENT_BOOKINGS_PATH}?${TAB_PARAM}=realizados`;

export const examResultUrl = (bookingId: string) => `${areas.patient.base}/exames/${bookingId}/resultado`;

export function parentUrl(pathname: string): string | undefined {
  const area = Object.values(areas).find(({ base }) => pathname === base || pathname.startsWith(`${base}/`));
  return area && parentLink(area, pathname)?.to;
}

export const BOOKING_PARAM = 'id';

export const bookingUrl = (bookingId: string, past = false) =>
  `${PATIENT_BOOKINGS_PATH}?${past ? `${TAB_PARAM}=realizados&` : ''}${BOOKING_PARAM}=${bookingId}`;
