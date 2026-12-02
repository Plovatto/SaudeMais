import { describe, expect, it } from 'vitest';
import { areas, NOTIFICATIONS_PATH } from '@constants/areas';
import { ROLE_SELECT_PATH } from '@lib/auth/return-to';
import { ROUTE_SEGMENTS } from './route-segments';
import {
  canonicalPath,
  localizedPath,
  pageTitle,
  pathLanguage,
  PRIVATE_PATHS,
  publicPageOf,
  publicPageTitle,
  PUBLIC_PAGES,
  translateRoutePath,
} from './site';

const [home, signUp] = PUBLIC_PAGES;
if (!home || !signUp) throw new Error('Public pages are missing');

describe('site pages', () => {
  it('keeps every signed-in area and the account pages out of the indexable addresses', () => {
    const areaPaths = Object.values(areas).map(({ base }) => `${base}/`);

    expect(PRIVATE_PATHS).toEqual(
      expect.arrayContaining([...areaPaths, NOTIFICATIONS_PATH, ROLE_SELECT_PATH]),
    );
  });

  it('finds the public page and the language of an address', () => {
    expect(publicPageOf('/cadastro')).toEqual({ page: signUp, language: 'pt' });
    expect(publicPageOf('/en/sign-up')).toEqual({ page: signUp, language: 'en' });
    expect(publicPageOf('/esqueci-senha')).toBeUndefined();
    expect(publicPageOf('/en/paciente')).toBeUndefined();
    expect(publicPageOf('/en/cadastro')).toBeUndefined();
    expect(publicPageOf('/sign-up')).toBeUndefined();
  });

  it('reads the language from the prefix or from a Portuguese public page only', () => {
    expect(pathLanguage('/en')).toBe('en');
    expect(pathLanguage('/en/qualquer')).toBe('en');
    expect(pathLanguage('/termos')).toBe('pt');
    expect(pathLanguage('/english')).toBeUndefined();
    expect(pathLanguage('/paciente')).toBeUndefined();
  });

  it('moves public pages between languages and keeps the query and hash', () => {
    expect(localizedPath('/login?returnTo=%2Fpaciente', 'en')).toBe('/en/login?returnTo=%2Fpaciente');
    expect(localizedPath('/en/terms#lgpd', 'pt')).toBe('/termos#lgpd');
    expect(localizedPath('/termos', 'pt')).toBe('/termos');
    expect(localizedPath('/cadastro', 'en')).toBe('/en/sign-up');
    expect(localizedPath('/esqueci-senha', 'en')).toBe('/en/forgot-password');
  });

  it('translates the signed-in areas to English slugs under the language prefix and back', () => {
    expect(localizedPath('/paciente/agendamentos?aba=realizados', 'en')).toBe(
      '/en/patient/bookings?aba=realizados',
    );
    expect(localizedPath('/paciente/consultas/nova', 'en')).toBe('/en/patient/appointments/new');
    expect(localizedPath('/paciente/exames/novo', 'en')).toBe('/en/patient/exams/new');
    expect(localizedPath('/paciente/consultas/c1/reagendar', 'en')).toBe(
      '/en/patient/appointments/c1/reschedule',
    );
    expect(localizedPath('/medico/pacientes/42/atendimentos', 'en')).toBe('/en/doctor/patients/42/visits');
    expect(localizedPath('/admin/configuracoes/unidades#x', 'en')).toBe('/en/admin/settings/units#x');
    expect(localizedPath('/notificacoes?perfil=medico', 'en')).toBe('/en/notifications?perfil=medico');
    expect(localizedPath('/en/patient/appointments/new', 'pt')).toBe('/paciente/consultas/nova');
    expect(localizedPath('/en/patient/exams/new', 'pt')).toBe('/paciente/exames/novo');
    expect(localizedPath('/en/admin/users', 'en')).toBe('/en/admin/users');
    expect(localizedPath('/', 'en')).toBe('/en');
    expect(localizedPath('/en', 'pt')).toBe('/');
    expect(localizedPath('relative', 'en')).toBe('relative');
  });

  it('reads any address as its Portuguese route', () => {
    expect(canonicalPath('/en/doctor/patients/42/exams')).toBe('/medico/pacientes/42/exames');
    expect(canonicalPath('/en/patient/bookings')).toBe('/paciente/agendamentos');
    expect(canonicalPath('/medico/agenda')).toBe('/medico/agenda');
    expect(canonicalPath('/en')).toBe('/');
    expect(canonicalPath('/english')).toBe('/english');
  });

  it('keeps one English slug per Portuguese route segment, so every address goes back and forth', () => {
    const english = Object.values(ROUTE_SEGMENTS);
    expect(new Set(english).size).toBe(english.length);
    for (const segment of Object.keys(ROUTE_SEGMENTS)) {
      const path = `/${segment}/:id/${segment}`;
      expect(canonicalPath(localizedPath(path, 'en'))).toBe(path);
      expect(translateRoutePath(segment, 'pt')).toBe(segment);
    }
  });

  it('names the home after the brand and the other pages after their title', () => {
    expect(publicPageTitle(home, 'Sign in')).toBe('Saúde+');
    expect(publicPageTitle(signUp, 'Create account')).toBe('Create account · Saúde+');
    expect(pageTitle(undefined)).toBe('Saúde+');
  });
});
