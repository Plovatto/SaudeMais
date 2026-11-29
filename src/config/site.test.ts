import { describe, expect, it } from 'vitest';
import { localizedPath, pageTitle, pathLanguage, publicPageOf, publicPageTitle, PUBLIC_PAGES } from './site';

const [home, signUp] = PUBLIC_PAGES;
if (!home || !signUp) throw new Error('Public pages are missing');

describe('site pages', () => {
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
    expect(localizedPath('/esqueci-senha', 'en')).toBe('/esqueci-senha');
  });

  it('names the home after the brand and the other pages after their title', () => {
    expect(publicPageTitle(home, 'Sign in')).toBe('Saúde+');
    expect(publicPageTitle(signUp, 'Create account')).toBe('Create account · Saúde+');
    expect(pageTitle(undefined)).toBe('Saúde+');
  });
});
