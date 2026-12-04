import type { Locator, Page } from '@playwright/test';
import { THEME_STORAGE_KEY, type Theme } from '../src/lib/theme';
import { expect, expectAccessible, test } from './support/fixtures';

const DESKTOP_MIN_WIDTH = 1024;
const REVEAL_PROJECT = 'chromium-desktop';

const COPY = {
  pt: {
    locale: 'pt-BR',
    path: '',
    title: 'Toda a sua saúde em um só lugar.',
    signUp: { name: 'Criar conta', url: /\/cadastro$/ },
    signIn: { name: 'Entrar', url: /\/login$/ },
  },
  en: {
    locale: 'en-US',
    path: 'en/',
    title: 'All your health in one place.',
    signUp: { name: 'Create account', url: /\/en\/sign-up$/ },
    signIn: { name: 'Sign in', url: /\/en\/login$/ },
  },
} as const;

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < DESKTOP_MIN_WIDTH;

const hero = (page: Page) => page.locator('[data-lp-hero]');

const heading = (page: Page, title: string) => page.getByRole('heading', { level: 1, name: title });

const consentBanner = (page: Page) => page.locator('[data-vt="consent"]');

const hasHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

async function useTheme(page: Page, theme: Theme) {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    THEME_STORAGE_KEY,
    theme,
  ] as const);
}

async function expectClearOfHeader(page: Page, title: Locator) {
  const header = page.locator('[data-vt="landing-header"]');
  await expect(title).toBeInViewport();
  await expect
    .poll(async () => {
      const [headerBox, titleBox] = await Promise.all([header.boundingBox(), title.boundingBox()]);
      return headerBox && titleBox ? titleBox.y - (headerBox.y + headerBox.height) : -1;
    })
    .toBeGreaterThanOrEqual(0);
}

async function openSection(page: Page, label: string) {
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: label, exact: true }).click();
    return;
  }
  await page
    .locator('[data-vt="landing-header"]')
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: label, exact: true })
    .click();
}

const HARNESS_WARNINGS = ['Service Worker registration blocked by Playwright'];

function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    if (HARNESS_WARNINGS.some((warning) => text.includes(warning))) return;
    if (message.type() === 'error' || message.type() === 'warning')
      problems.push(`${message.type()}: ${text}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

for (const [language, copy] of Object.entries(COPY)) {
  test.describe(`landing in ${language}`, () => {
    test.use({ locale: copy.locale });

    test('a visitor sees the headline and the sign-up and sign-in links lead to the right pages', async ({
      page,
    }) => {
      await page.goto(copy.path);
      await expect(heading(page, copy.title)).toBeVisible();

      await hero(page).getByRole('link', { name: copy.signUp.name, exact: true }).click();
      await expect(page).toHaveURL(copy.signUp.url);

      await page.goto(copy.path);
      await hero(page).getByRole('link', { name: copy.signIn.name, exact: true }).click();
      await expect(page).toHaveURL(copy.signIn.url);
    });

    for (const theme of ['light', 'dark'] as const) {
      test(`the ${theme} theme has no accessibility violations`, async ({ page }) => {
        await useTheme(page, theme);
        await page.goto(copy.path);
        await expect(heading(page, copy.title)).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expectAccessible(page);
      });
    }
  });
}

test('a signed-in patient opening the landing address ends up in the patient area', async ({ signedIn }) => {
  const page = await signedIn('patient');
  await page.goto('');
  await expect(page).toHaveURL(/\/paciente$/);
  await expect(heading(page, COPY.pt.title)).toHaveCount(0);
});

test('on a phone the page does not scroll sideways and the hero links and menu stay reachable with the consent banner open', async ({
  page,
}) => {
  test.skip(!isMobile(page), 'Phone layout only');
  await page.goto('');
  await expect(heading(page, COPY.pt.title)).toBeVisible();
  await page.waitForLoadState('networkidle');
  const banner = consentBanner(page);
  const asking = await banner.isVisible();

  expect(await hasHorizontalScroll(page)).toBe(false);
  await page.keyboard.press('End');
  expect(await hasHorizontalScroll(page)).toBe(false);
  await page.keyboard.press('Home');

  await hero(page).getByRole('link', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL(/\/cadastro$/);
  await page.goBack();
  await expect(heading(page, COPY.pt.title)).toBeVisible();
  if (asking) await expect(banner).toBeVisible();

  await hero(page).getByRole('link', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(heading(page, COPY.pt.title)).toBeVisible();
  if (asking) await expect(banner).toBeVisible();

  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu.getByRole('link', { name: 'Dúvidas', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Criar conta', exact: true })).toBeVisible();
});

test('the FAQ link scrolls to its section below the header and focuses the title', async ({ page }) => {
  await page.goto('');
  await expect(heading(page, COPY.pt.title)).toBeVisible();
  await openSection(page, 'Dúvidas');
  const title = page.locator('#faq h2');
  await expect(title).toBeFocused();
  await expectClearOfHeader(page, title);
});

test('opening the address with the FAQ anchor lands on the FAQ section', async ({ page }) => {
  await page.goto('#faq');
  const title = page.locator('#faq h2');
  await expect(title).toBeVisible();
  await expectClearOfHeader(page, title);
});

test('switching the language from the footer keeps the reader where they were', async ({ page }) => {
  await page.goto('');
  await expect(heading(page, COPY.pt.title)).toBeVisible();
  const footer = page.getByRole('contentinfo');
  await footer.scrollIntoViewIfNeeded();
  await footer.getByRole('button', { name: 'Idioma: Português' }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(heading(page, COPY.en.title)).toBeAttached();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('scrolling to the end reveals every section and keeps the console clean', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== REVEAL_PROJECT, 'Runs once, on desktop Chromium');
    const problems = watchConsole(page);
    await page.goto('');
    await expect(heading(page, COPY.pt.title)).toBeVisible();

    await page.evaluate(async () => {
      const root = document.documentElement;
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      for (let turns = 0; turns < 200; turns += 1) {
        if (window.scrollY + window.innerHeight >= root.scrollHeight - 1) return;
        window.scrollBy(0, window.innerHeight);
        await frame();
        await frame();
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    });

    const resting = () =>
      page.evaluate(() => {
        const onScreen = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter((element) => {
          const box = element.getBoundingClientRect();
          const { innerHeight } = window;
          return box.height > 0 && box.top >= innerHeight * 0.1 && box.bottom <= innerHeight * 0.85;
        });
        return {
          count: onScreen.length,
          faded: onScreen.filter((element) => Number(getComputedStyle(element).opacity) < 1).length,
        };
      });
    await expect.poll(resting).toEqual(expect.objectContaining({ faded: 0 }));
    expect((await resting()).count).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
});
