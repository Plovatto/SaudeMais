import type { Page } from '@playwright/test';
import { SITE_NAME } from '../src/config/site';
import { LANGUAGE_NAMES } from '../src/lib/i18n/language';
import { api } from './support/api';
import { tokenFor } from './support/auth';
import { admin, API_URL } from './support/env';
import { expect, signIn, test } from './support/fixtures';

const PORTUGUESE_LETTERS = /[ãõçáéíóúâêôàÃÕÇÁÉÍÓÚÂÊÔÀ]/;
const PORTUGUESE_WORDS =
  /\b(Entrar|Sair|Agendar|Consultas?|Voltar|Salvar|Cancelar|Buscar|Agendamentos|Exames|Nenhum|Nenhuma|Hoje|Ontem|Senha)\b/;
const NAMES = [SITE_NAME, ...Object.values(LANGUAGE_NAMES)];

type ApiData = { strings: () => Promise<string[]> };

function recordApiData(page: Page): ApiData {
  const strings = new Set<string>();
  const pending: Promise<void>[] = [];
  const collect = (value: unknown) => {
    if (typeof value === 'string') strings.add(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === 'object') Object.values(value).forEach(collect);
  };
  page.on('response', (response) => {
    if (!response.url().startsWith(API_URL)) return;
    if (!response.headers()['content-type']?.includes('application/json')) return;
    pending.push(response.json().then(collect, () => undefined));
  });
  return {
    strings: async () => {
      await Promise.all(pending);
      return [...strings, ...NAMES].sort((a, b) => b.length - a.length);
    },
  };
}

function withoutData(line: string, data: readonly string[], words: ReadonlySet<string>) {
  const stripped = data.reduce((text, value) => (value === '' ? text : text.split(value).join(' ')), line);
  return stripped
    .split(/\s+/)
    .filter((word) => !words.has(word.replace(/[,.;:()]/g, '')))
    .join(' ');
}

async function expectEnglish(page: Page, data: ApiData, path: string) {
  await page.goto(path);
  await expect(page).toHaveURL(new RegExp(`/${path}$`));
  await page.waitForLoadState('networkidle');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  await expect(page.locator('[data-splash-layer]')).toHaveCount(0);
  const known = await data.strings();
  const words = new Set(known.flatMap((value) => value.split(/[\s,.;:()]+/)));
  const text = await page.locator('body').innerText();
  const leftovers = text
    .split('\n')
    .map((line) => withoutData(line, known, words))
    .filter((line) => PORTUGUESE_LETTERS.test(line) || PORTUGUESE_WORDS.test(line));
  expect(leftovers, `Portuguese text on /${path}`).toEqual([]);
}

async function switchToEnglish(page: Page, englishPath: string) {
  await page
    .getByRole('button', { name: /abrir menu da conta/ })
    .locator('visible=true')
    .first()
    .click();
  await page.getByRole('menuitemradio', { name: LANGUAGE_NAMES.en }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveURL(new RegExp(`/${englishPath}$`));
}

async function keepingLocale(token: string, walk: () => Promise<void>) {
  const { locale, localeChosen } = await api.me(token);
  try {
    await walk();
  } finally {
    await api.setLocale(token, locale ?? 'pt', localeChosen);
  }
}

test('a visitor switches to English on the sign-in screen', async ({ page }) => {
  const data = recordApiData(page);
  await page.goto('login');
  await page.getByRole('button', { name: /^Idioma/ }).click();
  await page.getByRole('menuitemradio', { name: LANGUAGE_NAMES.en }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveURL(/\/en\/login$/);
  await expectEnglish(page, data, 'en/login');
});

test.describe('with an English system', () => {
  test.use({ locale: 'en-US' });

  test('a visitor opens the English public pages', async ({ page }) => {
    const data = recordApiData(page);
    for (const path of ['en/login', 'en/sign-up', 'en/terms', 'en/privacy'])
      await expectEnglish(page, data, path);
  });
});

test('a patient switches to English from the account menu and sees the patient area in English', async ({
  signedIn,
}) => {
  const page = await signedIn('patient');
  const data = recordApiData(page);
  await keepingLocale(await tokenFor('patient'), async () => {
    await page.goto('paciente');
    await switchToEnglish(page, 'en/patient');
    for (const path of [
      'en/patient',
      'en/patient/bookings',
      'en/patient/appointments/new',
      'en/patient/exams/new',
      'en/patient/profile',
    ])
      await expectEnglish(page, data, path);
    await page.goto('paciente/agendamentos');
    await expect(page).toHaveURL(new RegExp('/en/patient/bookings$'));
    await page.goto('paciente/agendamentos?aba=realizados');
    await expect(page).toHaveURL(new RegExp('/en/patient/bookings\\?tab=past$'));
  });
});

test('a doctor switches to English from the account menu and sees the doctor area in English', async ({
  signedIn,
}) => {
  const page = await signedIn('doctor');
  const data = recordApiData(page);
  await keepingLocale(await tokenFor('doctor'), async () => {
    await page.goto('medico');
    await switchToEnglish(page, 'en/doctor');
    for (const path of ['en/doctor', 'en/doctor/schedule', 'en/doctor/availability', 'en/doctor/profile'])
      await expectEnglish(page, data, path);
  });
});

test('the admin switches to English from the account menu and sees the admin area in English', async ({
  page,
}) => {
  const data = recordApiData(page);
  await keepingLocale(await api.login(admin()), async () => {
    await page.goto('login');
    await signIn(page, admin());
    await expect(page).not.toHaveURL(/\/login/);
    await page.goto('admin');
    await switchToEnglish(page, 'en/admin');
    for (const path of [
      'en/admin',
      'en/admin/users',
      'en/admin/reports',
      'en/admin/settings/scheduling',
      'en/admin/settings/units',
      'en/admin/settings/catalog',
      'en/admin/settings/integrations',
      'en/admin/settings/announcements',
      'en/admin/audit',
      'en/admin/profile',
    ])
      await expectEnglish(page, data, path);
  });
});
