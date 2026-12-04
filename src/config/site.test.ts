import { describe, expect, it } from 'vitest';
import { areas, NOTIFICATIONS_PATH } from '@constants/areas';
import { ROLE_SELECT_PATH } from '@lib/auth/return-to';
import { QUERY_NAMES, QUERY_VALUES, ROUTE_SEGMENTS } from './route-segments';
import {
  addressLanguage,
  canonicalPath,
  canonicalSearchParams,
  HOME_PAGE,
  localizedPagePath,
  localizedPath,
  localizedSearchParams,
  pageTitle,
  pathLanguage,
  PRIVATE_PATHS,
  PUBLIC_PAGE,
  publicPageOf,
  publicPageTitle,
  translateRoutePath,
} from './site';

const home = PUBLIC_PAGE.home;
const signUp = PUBLIC_PAGE.register;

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

  it('maps the home page to the root of each language', () => {
    expect(localizedPagePath(PUBLIC_PAGE.home, 'pt')).toBe('/');
    expect(localizedPagePath(PUBLIC_PAGE.home, 'en')).toBe('/en/');
    expect(publicPageOf('/')).toEqual({ page: PUBLIC_PAGE.home, language: 'pt' });
    expect(publicPageOf('/')?.page).toBe(PUBLIC_PAGE.home);
    expect(publicPageOf('/en')).toEqual({ page: PUBLIC_PAGE.home, language: 'en' });
    expect(publicPageOf('/en/')).toEqual({ page: PUBLIC_PAGE.home, language: 'en' });
    expect(HOME_PAGE.key).toBe('home');
  });

  it('reads the language from the prefix or from a Portuguese public page only', () => {
    expect(pathLanguage('/')).toBeUndefined();
    expect(pathLanguage('/en')).toBe('en');
    expect(pathLanguage('/en/')).toBe('en');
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
      '/en/patient/bookings?tab=past',
    );
    expect(localizedPath('/paciente/consultas/nova', 'en')).toBe('/en/patient/appointments/new');
    expect(localizedPath('/paciente/exames/novo', 'en')).toBe('/en/patient/exams/new');
    expect(localizedPath('/paciente/consultas/c1/reagendar', 'en')).toBe(
      '/en/patient/appointments/c1/reschedule',
    );
    expect(localizedPath('/medico/pacientes/42/atendimentos', 'en')).toBe('/en/doctor/patients/42/visits');
    expect(localizedPath('/admin/configuracoes/unidades#x', 'en')).toBe('/en/admin/settings/units#x');
    expect(localizedPath('/notificacoes?perfil=medico', 'en')).toBe('/en/notifications?role=doctor');
    expect(localizedPath('/en/patient/appointments/new', 'pt')).toBe('/paciente/consultas/nova');
    expect(localizedPath('/en/patient/exams/new', 'pt')).toBe('/paciente/exames/novo');
    expect(localizedPath('/en/admin/users', 'en')).toBe('/en/admin/users');
    expect(localizedPath('/', 'en')).toBe('/en/');
    expect(localizedPath('/?source=pwa#faq', 'en')).toBe('/en/?source=pwa#faq');
    expect(localizedPath('/en', 'pt')).toBe('/');
    expect(localizedPath('/en/', 'pt')).toBe('/');
    expect(localizedPath('/en/', 'en')).toBe('/en/');
    expect(localizedPath('relative', 'en')).toBe('relative');
  });

  it('never turns repeated or backslash separators into a protocol-relative address', () => {
    expect(canonicalPath('/en//evil.example')).toBe('/evil.example');
    expect(canonicalPath('//evil.example')).toBe('/evil.example');
    expect(localizedPath('/en//evil.example', 'pt')).toBe('/evil.example');
    expect(localizedPath('/en//evil.example/login?x=1#y', 'pt')).toBe('/evil.example/login?x=1#y');
    expect(localizedPath('//evil.example', 'pt')).toBe('/evil.example');
    expect(localizedPath('///evil.example', 'en')).toBe('/en/evil.example');
    expect(localizedPath('/en/\\evil.example', 'pt')).toBe('/evil.example');
    expect(localizedPath('/\\evil.example', 'pt')).toBe('/evil.example');
    expect(localizedPath('/en/\\/evil.example', 'pt')).toBe('/evil.example');
    expect(localizedPath('//', 'pt')).toBe('/');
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

  it('writes the query in the language of the address and reads it in both', () => {
    expect(localizedPath('/login?destino=%2Fpaciente', 'en')).toBe('/en/login?returnTo=%2Fpaciente');
    expect(localizedPath('/en/login?returnTo=%2Fpaciente', 'pt')).toBe('/login?destino=%2Fpaciente');
    expect(localizedPath('/en/patient/bookings?tab=past&id=b1#x', 'pt')).toBe(
      '/paciente/agendamentos?aba=realizados&id=b1#x',
    );
    expect(localizedPath('/admin/configuracoes?pagina-especialidades=2&pagina-unidades=3', 'en')).toBe(
      '/en/admin/settings?specialties-page=2&units-page=3',
    );
    expect(localizedPath('/admin/relatorios?pagina-ocupacao-medicos=3', 'en')).toBe(
      '/en/admin/reports?occupancy-page-doctors=3',
    );
    expect(localizedPath('/medico/pacientes/1/exames?etapa=requested', 'pt')).toBe(
      '/medico/pacientes/1/exames?etapa=pedidos',
    );
    expect(localizedPath('/medico/pacientes/1/exames?etapa=requested', 'en')).toBe(
      '/en/doctor/patients/1/exams?stage=requested',
    );
    expect(localizedPath('/paciente?', 'en')).toBe('/en/patient');

    const read = (search: string) => Object.fromEntries(canonicalSearchParams(new URLSearchParams(search)));
    expect(read('tab=past&role=doctor&page=2')).toEqual({ aba: 'realizados', perfil: 'medico', pagina: '2' });
    expect(read('aba=realizados&perfil=medico&pagina=2')).toEqual({
      aba: 'realizados',
      perfil: 'medico',
      pagina: '2',
    });
    expect(read('etapa=pedidos').etapa).toBe('requested');
    expect(read('state=to-confirm&returnTo=%2Fx')).toEqual({ situacao: 'a-confirmar', destino: '/x' });
    expect(read('constructor=toString&busca=Ana')).toEqual({ constructor: 'toString', busca: 'Ana' });
  });

  it('keeps every query word reversible, so a link written in one language reads back in the other', () => {
    const portuguese = Object.keys(QUERY_NAMES);
    const english = Object.values(QUERY_NAMES);
    expect(new Set(english).size).toBe(english.length);
    for (const name of portuguese) {
      const params = new URLSearchParams({ [name]: 'x' });
      for (const language of ['pt', 'en'] as const) {
        const written = localizedSearchParams(params, language);
        expect([...canonicalSearchParams(written).keys()]).toEqual([name]);
      }
    }
    for (const [name, values] of Object.entries(QUERY_VALUES)) {
      const words = Object.entries(values).flatMap(([canonical, translations]) => [
        canonical,
        ...Object.values(translations).filter((word) => word !== canonical),
      ]);
      expect(new Set(words).size, name).toBe(words.length);
      for (const canonical of Object.keys(values)) {
        for (const language of ['pt', 'en'] as const) {
          const written = localizedSearchParams(new URLSearchParams({ [name]: canonical }), language);
          expect(canonicalSearchParams(written).get(name), `${name}=${canonical}`).toBe(canonical);
        }
      }
    }
  });

  it('writes the query in the language of the address prefix', () => {
    expect(addressLanguage('/en/patient')).toBe('en');
    expect(addressLanguage('/paciente')).toBe('pt');
    expect(addressLanguage('/login')).toBe('pt');
  });

  it('names the home after the brand and the other pages after their title', () => {
    expect(publicPageTitle(home, 'Sign in')).toBe('Saúde+');
    expect(publicPageTitle(signUp, 'Create account')).toBe('Create account · Saúde+');
    expect(pageTitle(undefined)).toBe('Saúde+');
  });
});
