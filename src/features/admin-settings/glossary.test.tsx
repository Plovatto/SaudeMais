import { act, type queries, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { chooseOption } from '@/test/dropdown';
import { apiError, renderApp } from '@/test/render-app';
import { page, serveSettings as serve } from '@/test/settings-fixtures';

const PATH = '/admin/configuracoes/glossario';
const API = '/api/admin/translation-glossary';

const headache = { pt: ['dor de cabeça', 'cefaleia'], en: ['headache'], es: ['dolor de cabeza'] };
const fever = { pt: ['febre'], en: ['fever'], es: ['fiebre'] };
const rash = { pt: ['brotoeja'], en: ['rash'], es: ['sarpullido'] };

const builtIn = {
  id: null,
  builtInKey: 'dor-de-cabeca',
  origin: 'built_in',
  active: true,
  terms: headache,
  builtIn: headache,
  updatedAt: null,
};

const disabledOverride = {
  id: 'override-1',
  builtInKey: 'febre',
  origin: 'override',
  active: false,
  terms: null,
  builtIn: fever,
  updatedAt: '2026-11-20T12:00:00.000Z',
};

const custom = (overrides: Record<string, unknown> = {}) => ({
  id: 'custom-1',
  builtInKey: null,
  origin: 'custom',
  active: true,
  terms: rash,
  builtIn: null,
  updatedAt: '2026-11-20T12:00:00.000Z',
  ...overrides,
});

const changedOverride = {
  ...custom({ id: 'override-2', builtInKey: 'tosse', origin: 'override' }),
  terms: { pt: ['tosse seca'], en: ['dry cough'], es: ['tos seca'] },
  builtIn: { pt: ['tosse'], en: ['cough'], es: ['tos'] },
};

const rowOf = async (term: string) => (await screen.findByText(term)).closest('li') as HTMLElement;

const serveGlossary = (items: unknown[], write?: (method: string, body: unknown, url: URL) => unknown) =>
  serve({
    [API]: (method, body, url) =>
      method === 'GET'
        ? { status: 200, body: page(items) }
        : ((write?.(method, body, url) as ReturnType<typeof apiError> | undefined) ?? {
            status: 201,
            body: custom(),
          }),
    ...Object.fromEntries(
      ['custom-1', 'override-1', 'override-2'].map((id) => [
        `${API}/${id}`,
        (method: string, body: unknown, url: URL) =>
          (write?.(method, body, url) as ReturnType<typeof apiError> | undefined) ??
          (method === 'DELETE' ? { status: 204 } : { status: 200, body: custom() }),
      ]),
    ),
  });

const fillTerms = async (
  user: ReturnType<typeof renderApp>['user'],
  panel: Pick<ReturnType<typeof within<typeof queries>>, 'getByRole'>,
  values: Record<string, string>,
) => {
  for (const [label, value] of Object.entries(values)) {
    const input = panel.getByRole('textbox', { name: label });
    await user.clear(input);
    await user.type(input, value);
  }
};

describe('admin translation glossary', () => {
  it('lists built-in and admin entries with origin, terms in three languages and status', async () => {
    serveGlossary([
      builtIn,
      disabledOverride,
      custom({ active: false }),
      custom({ id: 'orphan-1', builtInKey: 'chave-antiga', origin: 'orphaned', active: false, terms: null }),
    ]);
    renderApp(PATH);

    const headacheRow = await rowOf('dor de cabeça');
    expect(within(headacheRow).getByText('Padrão')).toBeInTheDocument();
    expect(within(headacheRow).getByText('headache')).toHaveAttribute('lang', 'en');
    expect(within(headacheRow).getByText('dolor de cabeza')).toHaveAttribute('lang', 'es');
    expect(within(headacheRow).getByText('Ativo')).toBeInTheDocument();
    expect(within(headacheRow).getByRole('button', { name: 'Alterar dor de cabeça' })).toBeInTheDocument();
    expect(within(headacheRow).queryByRole('button', { name: /^Apagar/ })).not.toBeInTheDocument();

    const feverRow = await rowOf('febre');
    expect(within(feverRow).getByText('Padrão alterado')).toBeInTheDocument();
    expect(within(feverRow).getByText('Desativado')).toBeInTheDocument();
    expect(within(feverRow).getByRole('button', { name: 'Ativar febre' })).toBeInTheDocument();
    expect(within(feverRow).queryByRole('button', { name: /^Restaurar/ })).not.toBeInTheDocument();

    const rashRow = await rowOf('brotoeja');
    expect(within(rashRow).getByText('Personalizado')).toBeInTheDocument();

    const orphanRow = await rowOf('chave-antiga');
    expect(within(orphanRow).getByText('Sem padrão')).toBeInTheDocument();
    expect(within(orphanRow).getByText('Ignorado')).toBeInTheDocument();
    expect(within(orphanRow).getAllByText('chave-antiga')).toHaveLength(1);
    expect(orphanRow.querySelector('[lang="en"], [lang="es"]')).toBeNull();
    expect(within(orphanRow).getByRole('button', { name: 'Apagar chave-antiga' })).toBeInTheDocument();
    expect(within(rashRow).getByRole('button', { name: 'Apagar brotoeja' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Glossário' })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps the search, origin and page in the address and sends them to the API', async () => {
    const { calls } = serve({
      [API]: () => ({ status: 200, body: page([builtIn], 25) }),
    });
    const { user, router } = renderApp(`${PATH}?pagina-glossario=2`);
    await rowOf('dor de cabeça');

    const lastList = () => calls.filter((call) => call.url.pathname === API).at(-1)?.url.searchParams;
    expect(lastList()?.get('page')).toBe('2');

    await user.type(screen.getByRole('searchbox', { name: 'Buscar termos' }), 'cabeca');
    await waitFor(() => expect(lastList()?.get('search')).toBe('cabeca'));
    expect(router.state.location.search).toBe('?busca-glossario=cabeca');
    expect(lastList()?.get('page')).toBe('1');

    await chooseOption(user, screen.getByRole('button', { name: /^Origem dos termos/ }), 'Personalizados');

    await waitFor(() => expect(lastList()?.get('origin')).toBe('custom'));
    expect(new URLSearchParams(router.state.location.search).get('origem-glossario')).toBe('personalizado');
    expect(lastList()?.get('search')).toBe('cabeca');
    expect(await screen.findByText('dor de cabeça')).toBeInTheDocument();
  });

  it('reads the filters from the address and shows a filtered empty state', async () => {
    const { calls } = serve({ [API]: () => ({ status: 200, body: page([]) }) });
    renderApp(`${PATH}?busca-glossario=xyz&origem-glossario=sem-padrao`);

    expect(await screen.findByText('Nenhum termo encontrado com esses filtros.')).toBeInTheDocument();
    const list = calls.find((call) => call.url.pathname === API)?.url.searchParams;
    expect(list?.get('search')).toBe('xyz');
    expect(list?.get('origin')).toBe('orphaned');
  });

  it('creates a custom entry with a variant and validates repeated terms', async () => {
    const { calls } = serveGlossary([]);
    const { user } = renderApp(PATH);
    await screen.findByText('Nenhum termo no glossário.');

    await user.click(screen.getByRole('button', { name: 'Novo termo' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo termo' }));
    await user.click(panel.getByRole('button', { name: 'Adicionar termo' }));
    expect(
      await panel.findAllByText('Informe o termo (até 80 caracteres, com letras ou números).'),
    ).toHaveLength(3);

    await fillTerms(user, panel, {
      'Tradução usada (Português)': 'brotoeja',
      'Tradução usada (Inglês)': 'rash',
      'Tradução usada (Espanhol)': 'sarpullido',
    });
    await user.click(panel.getByRole('button', { name: 'Adicionar variante em Português' }));
    expect(panel.getByRole('textbox', { name: 'Variante 1 (Português)' })).toHaveFocus();
    await user.type(panel.getByRole('textbox', { name: 'Variante 1 (Português)' }), 'Brotoeja');
    await user.click(panel.getByRole('button', { name: 'Adicionar termo' }));
    expect(await panel.findByText('Este termo já está na lista deste idioma.')).toBeInTheDocument();

    await fillTerms(user, panel, { 'Variante 1 (Português)': 'miliária' });
    await user.click(panel.getByRole('button', { name: 'Adicionar termo' }));

    expect(await screen.findByText('Termo adicionado ao glossário.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      active: true,
      terms: { pt: ['brotoeja', 'miliária'], en: ['rash'], es: ['sarpullido'] },
    });
  });

  it('limits each language to eight terms and removes a variant', async () => {
    serveGlossary([]);
    const { user } = renderApp(PATH);
    await screen.findByText('Nenhum termo no glossário.');
    await user.click(screen.getByRole('button', { name: 'Novo termo' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo termo' }));

    const add = panel.getByRole('button', { name: 'Adicionar variante em Inglês' });
    for (let index = 0; index < 7; index += 1) await user.click(add);

    expect(add).toBeDisabled();
    expect(panel.getByRole('textbox', { name: 'Variante 7 (Inglês)' })).toHaveFocus();
    expect(panel.getByText('8 de 8 termos')).toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Remover Variante 7 (Inglês)' }));
    expect(add).toBeEnabled();
    expect(panel.getByRole('textbox', { name: 'Variante 6 (Inglês)' })).toHaveFocus();
  });

  it('overrides a built-in entry with the edited terms', async () => {
    const { calls } = serveGlossary([builtIn]);
    const { user } = renderApp(PATH);

    await user.click(
      within(await rowOf('dor de cabeça')).getByRole('button', { name: 'Alterar dor de cabeça' }),
    );
    const panel = within(await screen.findByRole('dialog', { name: 'Alterar termo padrão' }));
    expect(panel.getByRole('textbox', { name: 'Variante 1 (Português)' })).toHaveValue('cefaleia');
    expect(panel.getByRole('button', { name: 'Salvar' })).toBeDisabled();

    await fillTerms(user, panel, { 'Tradução usada (Inglês)': 'head pain' });
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Termo padrão alterado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      builtInKey: 'dor-de-cabeca',
      active: true,
      terms: { ...headache, en: ['head pain'] },
    });
  });

  it('reactivates a disabled built-in entry with terms when it is edited', async () => {
    const { calls } = serveGlossary([disabledOverride]);
    const { user } = renderApp(PATH);

    await user.click(within(await rowOf('febre')).getByRole('button', { name: 'Editar febre' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar termo' }));
    expect(panel.getByText(/Salvar volta a ativá-lo/)).toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Termo salvo.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')).toMatchObject({
      url: expect.objectContaining({ pathname: `${API}/override-1` }) as URL,
      body: { terms: fever, active: true },
    });
  });

  it('disables and enables entries with the right request for each origin', async () => {
    const { calls } = serveGlossary([builtIn, disabledOverride, custom({ active: false })]);
    const { user } = renderApp(PATH);

    await user.click(
      within(await rowOf('dor de cabeça')).getByRole('button', { name: 'Desativar dor de cabeça' }),
    );
    expect(await screen.findByText('Termo desativado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      builtInKey: 'dor-de-cabeca',
      active: false,
    });

    await user.click(within(await rowOf('brotoeja')).getByRole('button', { name: 'Ativar brotoeja' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')).toMatchObject({ body: { active: true } }),
    );

    await user.click(within(await rowOf('febre')).getByRole('button', { name: 'Ativar febre' }));
    await waitFor(() =>
      expect(
        calls.some((call) => call.method === 'DELETE' && call.url.pathname === `${API}/override-1`),
      ).toBe(true),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('confirms before disabling a changed built-in entry', async () => {
    const { calls } = serveGlossary([changedOverride]);
    const { user } = renderApp(PATH);

    await user.click(within(await rowOf('tosse seca')).getByRole('button', { name: 'Desativar tosse seca' }));
    const confirm = within(await screen.findByRole('dialog', { name: 'Desativar “tosse seca”?' }));
    expect(confirm.getByText(/Os termos alterados são descartados/)).toBeInTheDocument();
    await user.click(confirm.getByRole('button', { name: 'Desativar termo' }));

    expect(await screen.findByText('Termo desativado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ active: false });
  });

  it('deletes a custom entry and restores a changed built-in entry after confirming', async () => {
    const { calls } = serveGlossary([custom(), changedOverride]);
    const { user } = renderApp(PATH);

    await user.click(within(await rowOf('brotoeja')).getByRole('button', { name: 'Apagar brotoeja' }));
    let confirm = within(await screen.findByRole('dialog', { name: 'Apagar “brotoeja”?' }));
    expect(confirm.getByText(/Não é possível desfazer/)).toBeInTheDocument();
    await user.click(confirm.getByRole('button', { name: 'Apagar termo' }));
    expect(await screen.findByText('Termo apagado.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE' && call.url.pathname === `${API}/custom-1`)).toBe(
      true,
    );

    await user.click(
      within(await rowOf('tosse seca')).getByRole('button', { name: 'Restaurar o padrão de tosse seca' }),
    );
    confirm = within(await screen.findByRole('dialog', { name: 'Restaurar o padrão de “tosse seca”?' }));
    expect(confirm.getByText(/volta a usar os termos padrão/)).toBeInTheDocument();
    await user.click(confirm.getByRole('button', { name: 'Restaurar padrão' }));

    expect(await screen.findByText('Termo padrão restaurado.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE' && call.url.pathname === `${API}/override-2`)).toBe(
      true,
    );
  });

  it('shows conflicts, limits and field errors from the API in Portuguese', async () => {
    const responses = [
      apiError(409, 'TERM_TAKEN', { terms: 'API: termo repetido' }),
      apiError(400, 'VALIDATION_ERROR', { 'terms.en.1': 'API: termo inválido' }),
    ];
    serveGlossary([builtIn], (method) => {
      if (method === 'POST' && responses.length > 0) return responses.shift();
      if (method === 'POST') return apiError(422, 'GLOSSARY_LIMIT_REACHED');
      return undefined;
    });
    const { user } = renderApp(PATH);

    await user.click(
      within(await rowOf('dor de cabeça')).getByRole('button', { name: 'Alterar dor de cabeça' }),
    );
    const panel = within(await screen.findByRole('dialog', { name: 'Alterar termo padrão' }));
    await user.click(panel.getByRole('button', { name: 'Adicionar variante em Inglês' }));
    await user.type(panel.getByRole('textbox', { name: 'Variante 1 (Inglês)' }), 'cephalalgia');
    await user.click(panel.getByRole('button', { name: 'Salvar' }));
    expect(
      await panel.findByText('Um desses termos já está em outro item do glossário no mesmo idioma.'),
    ).toBeInTheDocument();

    await user.click(panel.getByRole('button', { name: 'Salvar' }));
    expect(await panel.findByText('API: termo inválido')).toBeInTheDocument();
    expect(panel.getByRole('textbox', { name: 'Variante 1 (Inglês)' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await user.click(panel.getByRole('button', { name: 'Cancelar' }));

    await user.click(
      within(await rowOf('dor de cabeça')).getByRole('button', { name: 'Desativar dor de cabeça' }),
    );
    expect(
      await screen.findByText(
        'O glossário chegou ao limite de 300 itens do administrador. Apague um antes de continuar.',
      ),
    ).toBeInTheDocument();
  });
});

describe('admin translation glossary in English', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('pt'));
  });

  it('lists entries, edits and confirms in English', async () => {
    serveGlossary([builtIn, changedOverride], (method) =>
      method === 'POST' ? apiError(409, 'BUILT_IN_OVERRIDDEN', { builtInKey: 'API' }) : undefined,
    );
    const { user } = renderApp(PATH);
    await rowOf('dor de cabeça');
    await act(() => i18n.changeLanguage('en'));

    expect(screen.getByRole('tab', { name: 'Glossary' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Medical glossary' })).toBeInTheDocument();
    const headacheRow = await rowOf('dor de cabeça');
    expect(within(headacheRow).getByText('Built-in')).toBeInTheDocument();
    expect(within(headacheRow).getByText('Active')).toBeInTheDocument();
    expect(within(await rowOf('tosse seca')).getByText('Changed built-in')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search terms' })).toBeInTheDocument();

    await user.click(within(headacheRow).getByRole('button', { name: 'Change dor de cabeça' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Change built-in entry' }));
    expect(panel.getByRole('group', { name: 'Spanish' })).toBeInTheDocument();
    await fillTerms(user, panel, { 'Translation used (English)': 'head pain' });
    await user.click(panel.getByRole('button', { name: 'Save' }));
    expect(
      await panel.findByText(
        'This built-in entry has already been changed. Refresh the list and edit that change.',
      ),
    ).toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Cancel' }));

    await user.click(
      within(await rowOf('tosse seca')).getByRole('button', { name: 'Restore the default for tosse seca' }),
    );
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Restore the default for “tosse seca”?' }),
    );
    expect(confirm.getByRole('button', { name: 'Restore default' })).toBeInTheDocument();
  });
});
