import type { ComponentType } from 'react';
import { generatePath, redirect, type LoaderFunction, type RouteObject } from 'react-router';
import { RootFallback, RootRoute } from '@components/layout/RootRoute';
import type { RouteHandle, RouteSeo } from '@components/layout/route-handle';
import {
  HOME_PAGE,
  LANGUAGE_PREFIX,
  localizedPagePath,
  localizedPath,
  pathLanguage,
  PUBLIC_PAGE,
  translateRoutePath,
  type PublicPageKey,
} from '@config/site';
import { adminUserUrl, DOCTOR_SECTION } from '@constants/admin-users';
import { areas, NOTIFICATIONS_PATH, type Area, type NavKey } from '@constants/areas';
import { loadAuthFeature } from '@features/auth/load-auth-feature';
import { ForbiddenPage, NotFoundPage, RouteError, RouteErrorBoundary } from '@features/errors';
import { sessionToken } from '@lib/auth/session';
import {
  currentLanguage,
  DEFAULT_LANGUAGE,
  i18n,
  LANGUAGES,
  storedLanguagePreference,
  type Language,
} from '@lib/i18n';
import { PublicOnly, RequireRole, RequireSession } from './guards';

const lazyComponent = (load: () => Promise<ComponentType>) => async () => ({ Component: await load() });

const placeholder = lazyComponent(
  async () => (await import('@components/layout/PlaceholderPage')).PlaceholderPage,
);

const indexable: RouteSeo = { index: true };

const notFound: RouteObject = {
  path: '*',
  handle: { title: 'pages.notFound' },
  Component: NotFoundPage,
};

interface PageOptions {
  lazy?: typeof placeholder;
  surface?: RouteHandle['surface'];
  crumb?: NavKey | undefined;
  seo?: RouteSeo;
  loader?: LoaderFunction;
}

const page = (
  path: string,
  title: NavKey,
  { lazy = placeholder, surface, crumb, seo, loader }: PageOptions = {},
): RouteObject => ({
  ...(path === '' ? { index: true } : { path }),
  handle: { title, ...(surface && { surface }), ...(crumb && { crumb }), ...(seo && { seo }) },
  ErrorBoundary: RouteError,
  ...(loader && { loader, shouldRevalidate: () => false }),
  lazy,
});

type AuthScreenName =
  | 'LoginPage'
  | 'RegisterPage'
  | 'ForgotPasswordPage'
  | 'ResetPasswordPage'
  | 'ConfirmEmailPage'
  | 'AttendancePage'
  | 'TermsPage'
  | 'PrivacyPage'
  | 'RoleSelectPage';

const landingPage = async () => {
  const [{ LandingPage }] = await Promise.all([import('@features/landing'), i18n.loadNamespaces('landing')]);
  return { Component: LandingPage };
};

const landingLanguage: LoaderFunction = ({ request }) => {
  const { pathname, search } = new URL(request.url);
  if (pathname !== '/' || storedLanguagePreference() !== 'en') return null;
  return redirect(`${localizedPagePath(HOME_PAGE, 'en')}${search}${window.location.hash}`);
};

const authScreen = (name: AuthScreenName) => lazyComponent(async () => (await loadAuthFeature())[name]);

const areaScreens: Record<string, typeof placeholder> = {
  perfil: lazyComponent(async () => (await import('@features/profile')).ProfilePage),
  agendamentos: lazyComponent(async () => (await import('@features/patient-bookings')).PatientBookingsPage),
  usuarios: lazyComponent(async () => (await import('@features/admin-users')).UsersPage),
  relatorios: lazyComponent(async () => (await import('@features/admin-reports')).AdminReportsPage),
  auditoria: lazyComponent(async () => (await import('@features/admin-audit')).AuditLogPage),
  'configuracoes/*': lazyComponent(async () => (await import('@features/admin-settings')).AdminSettingsPage),
  agenda: lazyComponent(async () => (await import('@features/doctor-agenda')).DoctorAgendaPage),
  indicadores: lazyComponent(async () => (await import('@features/doctor-agenda')).DoctorInsightsPage),
  'pacientes/:id/*': lazyComponent(async () => (await import('@features/patient-chart')).PatientChartPage),
  disponibilidade: lazyComponent(async () => (await import('@features/doctor-schedule')).DoctorSchedulePage),
  'consultas/nova': lazyComponent(
    async () => (await import('@features/book-appointment')).BookAppointmentPage,
  ),
  'exames/novo': lazyComponent(async () => (await import('@features/book-exam')).BookExamPage),
  'consultas/:id/reagendar': lazyComponent(
    async () => (await import('@features/book-appointment')).RescheduleAppointmentPage,
  ),
  'exames/:id/reagendar': lazyComponent(async () => (await import('@features/book-exam')).RescheduleExamPage),
  'exames/:id/resultado': lazyComponent(async () => (await import('@features/exam-result')).ExamResultPage),
  saude: lazyComponent(async () => (await import('@features/my-health')).MyHealthPage),
};

const homeScreens: Partial<Record<Area['role'], typeof placeholder>> = {
  patient: lazyComponent(async () => (await import('@features/patient-home')).PatientHomePage),
  doctor: lazyComponent(async () => (await import('@features/doctor-agenda')).DoctorHomePage),
  admin: lazyComponent(async () => (await import('@features/admin-home')).AdminHomePage),
};

const areaRedirects: Partial<Record<Area['role'], RouteObject[]>> = {
  admin: [
    { path: 'usuarios/:id', loader: ({ params }) => redirect(adminUserUrl(params.id ?? '')) },
    {
      path: 'usuarios/:id/medico',
      loader: ({ params }) => redirect(adminUserUrl(params.id ?? '', DOCTOR_SECTION)),
    },
  ],
};

const screenFor = (area: Area, path: string) =>
  (path === '' ? homeScreens[area.role] : areaScreens[path]) ?? placeholder;

const roleRoute = (path: string, children: RouteObject[], role?: Area['role']): RouteObject => ({
  path,
  ...(role && { handle: { role } }),
  Component: RequireRole,
  children: [
    {
      lazy: lazyComponent(async () => (await import('@components/layout/RoleLayout')).RoleLayout),
      children,
    },
  ],
});

const areaRoute = (area: Area): RouteObject =>
  roleRoute(
    area.base.slice(1),
    [
      ...area.pages.map(({ path, title, crumb }) =>
        page(path, title, { lazy: screenFor(area, path), crumb }),
      ),
      ...(areaRedirects[area.role] ?? []),
      notFound,
    ],
    area.role,
  );

const seoPage = (key: PublicPageKey, options: PageOptions): RouteObject =>
  page(PUBLIC_PAGE[key].slugs[DEFAULT_LANGUAGE], `pages.${key}`, { ...options, seo: indexable });

const notificationsRoute = roleRoute(NOTIFICATIONS_PATH.slice(1), [
  page('', 'pages.notifications', {
    lazy: lazyComponent(async () => (await import('@features/notifications')).NotificationsPage),
  }),
]);

const verifyDocument = lazyComponent(
  async () => (await import('@features/clinical-documents')).VerifyDocumentPage,
);

const appRoutes: RouteObject[] = [
  {
    lazy: lazyComponent(async () => (await import('@components/layout/PublicLayout')).PublicLayout),
    children: [
      {
        Component: PublicOnly,
        children: [
          seoPage('home', { lazy: landingPage, surface: 'landing', loader: landingLanguage }),
          seoPage('login', { lazy: authScreen('LoginPage'), surface: 'brand' }),
          seoPage('register', { lazy: authScreen('RegisterPage'), surface: 'brand' }),
        ],
      },
      seoPage('terms', { lazy: authScreen('TermsPage') }),
      seoPage('privacy', { lazy: authScreen('PrivacyPage') }),
      {
        Component: PublicOnly,
        children: [
          page('esqueci-senha', 'pages.forgotPassword', {
            lazy: authScreen('ForgotPasswordPage'),
            surface: 'brand',
          }),
        ],
      },
      {
        Component: RequireSession,
        children: [
          page('perfis', 'pages.roleSelect', { lazy: authScreen('RoleSelectPage'), surface: 'brand' }),
        ],
      },
      page('redefinir-senha', 'pages.resetPassword', {
        lazy: authScreen('ResetPasswordPage'),
        surface: 'brand',
      }),
      page('confirmar-email', 'pages.confirmEmail', {
        lazy: authScreen('ConfirmEmailPage'),
        surface: 'brand',
      }),
      page('presenca', 'pages.attendance', { lazy: authScreen('AttendancePage'), surface: 'brand' }),
      page('verificar', 'pages.verifyDocument', { lazy: verifyDocument }),
      { path: '403', handle: { title: 'pages.forbidden' }, Component: ForbiddenPage },
      notFound,
    ],
  },
  { Component: RequireSession, children: [...Object.values(areas).map(areaRoute), notificationsRoute] },
];

const followLanguage =
  (pattern: string, routeLanguage: Language): LoaderFunction =>
  ({ params, request }) => {
    const language = currentLanguage();
    if (language === routeLanguage) return null;
    const path = generatePath(pattern || '/', params);
    if (sessionToken() === null && pathLanguage(path)) return null;
    return redirect(localizedPath(`${path}${new URL(request.url).search}`, language));
  };

function localizeRoute(route: RouteObject, language: Language, parent: string, prefix = ''): RouteObject {
  const own = route.path === undefined ? undefined : translateRoutePath(route.path, language);
  const path = prefix ? [prefix, own].filter(Boolean).join('/') : own;
  const pattern = path === undefined ? parent : `${parent}/${path}`;
  const at = path === undefined ? {} : { path };
  if (route.children) {
    return {
      ...route,
      ...at,
      children: route.children.map((child) => localizeRoute(child, language, pattern)),
    };
  }
  if (route.loader) return { ...route, ...at };
  return { ...route, ...at, loader: followLanguage(pattern, language), shouldRevalidate: () => false };
}

const languageRoutes = (language: Language): RouteObject[] =>
  appRoutes.map((route) => localizeRoute(route, language, '', LANGUAGE_PREFIX[language].slice(1)));

export const routes: RouteObject[] = [
  {
    Component: RootRoute,
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: RootFallback,
    children: LANGUAGES.flatMap(languageRoutes),
  },
];
