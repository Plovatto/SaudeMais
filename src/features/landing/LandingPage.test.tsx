import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
  type MockInstance,
} from 'vitest';
import { stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { mockFetch, renderApp, signIn, TEST_TOKEN } from '@/test/render-app';
import { PAGE_TITLE_ID } from '@components/layout/PageTitle';
import { loadAuthFeature } from '@features/auth/load-auth-feature';
import { SESSION_STORAGE_KEY } from '@lib/auth/token-store';
import { i18n, initI18n, LANGUAGE_CHOICE_KEY } from '@lib/i18n';
import { DESKTOP_QUERY } from '@hooks/useMediaQuery';

const TITLE = 'Toda a sua saúde em um só lugar.';

const SCROLL_POSITIONS_KEY = 'react-router-scroll-positions';

const renderAt = (path: string) => renderApp(path);

const landingHeading = () => screen.findByRole('heading', { level: 1, name: TITLE });

const heroActions = () => {
  const hero = document.querySelector<HTMLElement>('[data-lp-hero]');
  if (!hero) throw new Error('Hero section not found');
  return within(hero);
};

const landingHeader = () => {
  const header = document.querySelector<HTMLElement>('header[data-vt="landing-header"]');
  if (!header) throw new Error('Landing header not found');
  return header;
};

const titleFocusCalls = (focus: MockInstance<HTMLElement['focus']>) =>
  focus.mock.calls.filter((_call, index) => {
    const element: unknown = focus.mock.contexts[index];
    return element instanceof HTMLElement && element.id === PAGE_TITLE_ID;
  });

const onDesktop = () => stubMatchMedia((query) => query === DESKTOP_QUERY);

type LinkPair = [text: string | null, href: string | null];

const linksOf = (scope: HTMLElement): LinkPair[] =>
  within(scope)
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href')]);

const SECTION_LINKS: LinkPair[] = [
  ['Recursos', '#features'],
  ['Para quem é', '#audiences'],
  ['Segurança', '#security'],
  ['Dúvidas', '#faq'],
];

beforeAll(async () => {
  await Promise.all([import('@features/landing'), loadAuthFeature()]);
  await initI18n('en');
  await i18n.loadNamespaces(['landing', 'auth']);
});

beforeEach(() => {
  sessionStorage.setItem(SCROLL_POSITIONS_KEY, '{}');
});

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

function watchForLanding(): () => boolean {
  let appeared = false;
  const observer = new MutationObserver(() => {
    if (document.body.textContent?.includes(TITLE)) appeared = true;
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  onTestFinished(() => observer.disconnect());
  return () => appeared;
}

describe('landing route', () => {
  it('shows the landing to a visitor at the root', async () => {
    const { router } = renderAt('/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(heroActions().getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    expect(heroActions().getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    expect(router.state.location.pathname).toBe('/');
  });

  it('shows the English landing at /en/', async () => {
    await initI18n('en');
    renderAt('/en/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'All your health in one place.' }),
    ).toBeInTheDocument();
    expect(heroActions().getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      '/en/sign-up',
    );
    expect(heroActions().getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/login');
  });

  it('sends a signed-in visitor at the root to their area', async () => {
    signIn(['patient']);
    const landingAppeared = watchForLanding();
    const { router } = renderAt('/');

    expect(screen.queryByRole('heading', { level: 1, name: TITLE })).not.toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(landingAppeared()).toBe(false);
  });

  it('honours destino for a signed-in visitor', async () => {
    signIn(['patient']);
    const landingAppeared = watchForLanding();
    const { router } = renderAt('/?destino=/paciente/agendamentos');

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente/agendamentos'));
    expect(landingAppeared()).toBe(false);
  });

  it('falls back to the landing when the stored session expired', async () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, TEST_TOKEN);
    mockFetch(() => ({ status: 401, body: { message: 'Sua sessão expirou.', code: 'UNAUTHENTICATED' } }));
    const { router } = renderAt('/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});

describe('landing language', () => {
  const systemIs = (...languages: string[]) =>
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);

  const englishHeading = () =>
    screen.findByRole('heading', { level: 1, name: 'All your health in one place.' });

  it('redirects the root to /en/ on first load when the system is in English', async () => {
    systemIs('en-US');
    await initI18n('en');
    window.history.replaceState(null, '', '/');
    const { router } = renderAt('/');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/'));
    expect(await englishHeading()).toBeInTheDocument();
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });

  it('redirects the root to /en/ when English is the manual choice', async () => {
    systemIs('pt-BR');
    localStorage.setItem(LANGUAGE_CHOICE_KEY, 'en');
    await initI18n('en');
    const { router } = renderAt('/');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/'));
    expect(await englishHeading()).toBeInTheDocument();
  });

  it('keeps the query when redirecting the root to /en/', async () => {
    await initI18n('en');
    const { router } = renderAt('/?source=pwa');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/'));
    expect(router.state.location.search).toBe('?source=pwa');
  });

  it('keeps the section anchor when redirecting the root to /en/', async () => {
    await initI18n('en');
    window.history.replaceState(null, '', '/#faq');
    const { router } = renderAt('/#faq');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/'));
    expect(router.state.location.hash).toBe('#faq');
  });

  it('keeps the Portuguese landing when the system is in Portuguese', async () => {
    systemIs('pt-BR');
    const { router } = renderAt('/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('sends the English landing to Portuguese when the system is in Portuguese', async () => {
    systemIs('pt-BR');
    const { router } = renderAt('/en/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });

  it('keeps the English landing when the system is in English', async () => {
    systemIs('en-US');
    await initI18n('en');
    const { router } = renderAt('/en/');

    expect(await englishHeading()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/');
  });

  it('keeps the Portuguese landing when Portuguese is the manual choice over an English system', async () => {
    systemIs('en-US');
    localStorage.setItem(LANGUAGE_CHOICE_KEY, 'pt');
    const { router } = renderAt('/en/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});

describe('landing header', () => {
  it('opens the menu with the section links on small screens', async () => {
    stubMatchMedia(() => false);
    const { user } = renderAt('/');
    await landingHeading();

    const header = landingHeader();
    expect(within(header).queryByRole('navigation')).not.toBeInTheDocument();
    expect(within(header).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    await user.click(within(header).getByRole('button', { name: 'Abrir menu' }));

    const menu = within(await screen.findByRole('dialog', { name: 'Menu' }));
    const nav = menu.getByRole('navigation', { name: 'Principal' });
    expect(linksOf(nav)).toEqual(SECTION_LINKS);
    expect(menu.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    expect(menu.getByRole('button', { name: 'Idioma: Português' })).toBeInTheDocument();
    expect(menu.getByRole('button', { name: 'Usar tema escuro' })).toBeInTheDocument();
  });

  it('moves focus to the chosen section after closing the menu', async () => {
    stubMatchMedia(() => false);
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    const { user } = renderAt('/');
    await landingHeading();

    const menuButton = within(landingHeader()).getByRole('button', { name: 'Abrir menu' });
    await user.click(menuButton);
    const menu = within(await screen.findByRole('dialog', { name: 'Menu' }));
    await user.click(menu.getByRole('link', { name: 'Dúvidas' }));

    const heading = await screen.findByRole('heading', { level: 2, name: 'Dúvidas frequentes.' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(menuButton).not.toHaveFocus();
    expect(scrollIntoView.mock.contexts).toContain(heading.closest('section'));
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
  });

  it('shows the links, controls and both actions inline on desktop', async () => {
    onDesktop();
    renderAt('/');
    await landingHeading();

    const header = landingHeader();
    const nav = within(header).getByRole('navigation', { name: 'Principal' });
    expect(linksOf(nav)).toEqual(SECTION_LINKS);
    expect(within(header).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    expect(within(header).getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    expect(within(header).getByRole('button', { name: 'Idioma: Português' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: 'Usar tema escuro' })).toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: 'Abrir menu' })).not.toBeInTheDocument();
  });

  it('scrolls to the section and focuses its heading from the inline links', async () => {
    onDesktop();
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    const { user } = renderAt('/');
    await landingHeading();

    await user.click(within(landingHeader()).getByRole('link', { name: 'Segurança' }));

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Seus dados de saúde, bem guardados.' }),
    ).toHaveFocus();
    expect(scrollIntoView.mock.contexts).toContain(document.getElementById('security'));
  });

  it('gives every anchor target a heading that can take focus', async () => {
    renderAt('/');
    await landingHeading();

    for (const id of ['features', 'audiences', 'security', 'faq']) {
      const section = document.getElementById(id);
      expect(section, id).toBeInstanceOf(HTMLElement);
      expect(section?.getAttribute('aria-labelledby'), id).toBeTruthy();
      expect(section?.querySelector('h2'), id).toHaveAttribute('tabindex', '-1');
    }
  });

  it('switches the header to the page tone once the hero is behind', async () => {
    onDesktop();
    const observers = stubIntersectionObserver();
    renderAt('/');
    await landingHeading();

    const header = landingHeader();
    const language = within(header).getByRole('button', { name: 'Idioma: Português' });
    expect(header).not.toHaveAttribute('data-scrolled');
    expect(language.className).toContain('text-white/80');

    const hero = observers
      .filter((observer) => observer.observed.some((el) => el.closest('[data-lp-hero]')))
      .at(-1);
    if (!hero) throw new Error('Hero marker is not observed');
    act(() =>
      hero.callback([{ isIntersecting: false, boundingClientRect: { bottom: -1 } as DOMRectReadOnly }]),
    );

    expect(header).toHaveAttribute('data-scrolled');
    expect(language.className).not.toContain('text-white/80');
  });

  it('keeps the scroll position and lands on /en/ when only the language changes', async () => {
    onDesktop();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const { user, router } = renderAt('/');
    await landingHeading();
    scrollTo.mockClear();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    await user.click(within(landingHeader()).getByRole('button', { name: 'Idioma: Português' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'English' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'All your health in one place.' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(titleFocusCalls(focus)).toEqual([[{ preventScroll: true }]]));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('moves focus to the new page title with a plain focus on a real route change', async () => {
    const { user } = renderAt('/');
    await landingHeading();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    await user.click(heroActions().getByRole('link', { name: 'Entrar' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'Entrar' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(titleFocusCalls(focus)).toEqual([[]]);
  });
});

describe('landing hero', () => {
  it('keeps the hero mock out of the accessibility tree', async () => {
    renderAt('/');
    const hero = (await landingHeading()).closest('section');
    if (!hero) throw new Error('Hero section not found');

    const actions = ['Criar conta', 'Entrar'];
    expect(
      within(hero)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(actions);
    const focusable = [
      ...hero.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => !element.closest('[inert]'));
    expect(focusable.map((element) => element.textContent || element.getAttribute('aria-label'))).toEqual(
      actions,
    );

    const mock = hero.querySelector('[aria-hidden="true"][inert]');
    expect(mock).toHaveTextContent('Bom dia, Marina');
    expect(mock).toHaveTextContent('Consulta confirmada');
    expect(within(hero).getByText(/^Prévia do Saúde\+ no celular/)).toHaveClass('sr-only');
  });
});

describe('landing hero entrance', () => {
  it('plays the hero entrance every time the landing opens', async () => {
    renderAt('/');
    await landingHeading();
    cleanup();

    renderAt('/');
    await landingHeading();

    expect(document.querySelector('[data-lp-hero]')).toHaveAttribute('data-lp-hero', 'entrance');
  });
});

describe('landing footer', () => {
  it('links the sections, the account pages and the legal pages', async () => {
    renderAt('/');
    await landingHeading();

    const footer = within(screen.getByRole('contentinfo'));
    const nav = footer.getByRole('navigation', { name: 'Rodapé' });
    expect(linksOf(nav)).toEqual([
      ['Recursos', '#features'],
      ['Segurança', '#security'],
      ['Dúvidas', '#faq'],
      ['Entrar', '/login'],
      ['Criar conta', '/cadastro'],
    ]);
    expect(footer.getByRole('link', { name: 'Termos de uso' })).toHaveAttribute('href', '/termos');
    expect(footer.getByRole('link', { name: 'Política de privacidade' })).toHaveAttribute(
      'href',
      '/privacidade',
    );
    expect(footer.getByText('Consultas, exames e receitas em um só lugar.')).toBeInTheDocument();
    expect(footer.getByText('© 2026 Saúde+')).toBeInTheDocument();
    expect(footer.getByRole('button', { name: 'Idioma: Português' })).toBeInTheDocument();
    expect(footer.getByRole('button', { name: 'Usar tema escuro' })).toBeInTheDocument();
  });

  it('points the legal and account links at the English pages', async () => {
    await initI18n('en');
    renderAt('/en/');
    await screen.findByRole('heading', { level: 1, name: 'All your health in one place.' });

    const footer = within(screen.getByRole('contentinfo'));
    const nav = footer.getByRole('navigation', { name: 'Footer' });
    expect(linksOf(nav)).toEqual([
      ['Features', '#features'],
      ['Security', '#security'],
      ['FAQ', '#faq'],
      ['Sign in', '/en/login'],
      ['Create account', '/en/sign-up'],
    ]);
    expect(footer.getByRole('link', { name: 'Terms of use' })).toHaveAttribute('href', '/en/terms');
    expect(footer.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/en/privacy');
  });
});
