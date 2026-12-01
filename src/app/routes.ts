import type { ComponentType } from 'react';
import { redirect, type RouteObject } from 'react-router';
import { RootFallback, RootRoute } from '@components/layout/RootRoute';
import type { RouteSeo } from '@components/layout/route-handle';
import { HOME_PAGE, LANGUAGE_PREFIX, localizedPagePath, PUBLIC_PAGE, type PublicPageKey } from '@config/site';
import { adminUserUrl, DOCTOR_SECTION } from '@constants/admin-users';
import { areas, NOTIFICATIONS_PATH, type Area, type NavKey } from '@constants/areas';
import { ForbiddenPage, NotFoundPage, RouteError, RouteErrorBoundary } from '@features/errors';
import { DEFAULT_LANGUAGE, detectLanguage, type Language } from '@lib/i18n';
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
  surface?: 'brand';
  crumb?: NavKey | undefined;
  seo?: RouteSeo;
}

const page = (
  path: string,
  title: NavKey,
  { lazy = placeholder, surface, crumb, seo }: PageOptions = {},
): RouteObject => ({
  ...(path === '' ? { index: true } : { path }),
  handle: { title, ...(surface && { surface }), ...(crumb && { crumb }), ...(seo && { seo }) },
  ErrorBoundary: RouteError,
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

const authScreen = (name: AuthScreenName) =>
  lazyComponent(async () => (await import('@features/auth'))[name]);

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
    area.base,
    [
      ...area.pages.map(({ path, title, crumb }) =>
        page(path, title, { lazy: screenFor(area, path), crumb }),
      ),
      ...(areaRedirects[area.role] ?? []),
      notFound,
    ],
    area.role,
  );

const seoPage = (key: PublicPageKey, language: Language, options: PageOptions): RouteObject =>
  page(PUBLIC_PAGE[key].slugs[language], `pages.${key}`, { ...options, seo: indexable });

const seoPages = (language: Language): RouteObject[] => [
  {
    Component: PublicOnly,
    children: [
      seoPage('login', language, { lazy: authScreen('LoginPage'), surface: 'brand' }),
      seoPage('register', language, { lazy: authScreen('RegisterPage'), surface: 'brand' }),
    ],
  },
  seoPage('terms', language, { lazy: authScreen('TermsPage') }),
  seoPage('privacy', language, { lazy: authScreen('PrivacyPage') }),
];

const verifyDocument = lazyComponent(
  async () => (await import('@features/clinical-documents')).VerifyDocumentPage,
);

const englishPages: RouteObject = {
  path: LANGUAGE_PREFIX.en.slice(1),
  children: [
    { index: true, loader: () => redirect(localizedPagePath(HOME_PAGE, 'en')) },
    ...seoPages('en'),
    page('verify', 'pages.verifyDocument', { lazy: verifyDocument }),
    notFound,
  ],
};

const notificationsRoute = roleRoute(NOTIFICATIONS_PATH, [
  page('', 'pages.notifications', {
    lazy: lazyComponent(async () => (await import('@features/notifications')).NotificationsPage),
  }),
]);

export const routes: RouteObject[] = [
  {
    Component: RootRoute,
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: RootFallback,
    children: [
      {
        lazy: lazyComponent(async () => (await import('@components/layout/PublicLayout')).PublicLayout),
        children: [
          { index: true, loader: () => redirect(localizedPagePath(HOME_PAGE, detectLanguage())) },
          ...seoPages(DEFAULT_LANGUAGE),
          englishPages,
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
    ],
  },
];
