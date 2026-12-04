import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { chooseOption } from '@/test/dropdown';
import { mockFetch } from '@/test/render-app';
import { CepField } from './CepField';

const paulista = {
  cep: '01310-100',
  logradouro: 'Avenida Paulista',
  bairro: 'Bela Vista',
  localidade: 'São Paulo',
  uf: 'SP',
};

const expected = {
  cep: '01310-100',
  street: 'Avenida Paulista',
  neighborhood: 'Bela Vista',
  city: 'São Paulo',
  uf: 'SP',
};

function setup(handler: (path: string) => { status: number; body?: unknown }) {
  const fetchMock = mockFetch(handler);
  const onFound = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CepField onFound={onFound} />
    </QueryClientProvider>,
  );
  return { fetchMock, onFound, user: userEvent.setup() };
}

describe('CepField', () => {
  it('fills the address once the eighth digit is typed', async () => {
    const { fetchMock, onFound, user } = setup(() => ({ status: 200, body: paulista }));

    await user.type(screen.getByRole('textbox', { name: 'CEP' }), '01310100');

    await vi.waitFor(() => expect(onFound).toHaveBeenCalledWith(expected));
    expect(screen.getByRole('textbox', { name: 'CEP' })).toHaveValue('01310-100');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps what was typed by hand while the ZIP code stays the same', async () => {
    const { onFound, user } = setup(() => ({ status: 200, body: paulista }));
    const input = screen.getByRole('textbox', { name: 'CEP' });

    await user.type(input, '01310100');
    await vi.waitFor(() => expect(onFound).toHaveBeenCalledTimes(1));
    await user.type(input, '0');

    expect(onFound).toHaveBeenCalledTimes(1);
  });

  it('fills the address again when the same ZIP code is retyped after being incomplete', async () => {
    const { fetchMock, onFound, user } = setup(() => ({ status: 200, body: paulista }));
    const input = screen.getByRole('textbox', { name: 'CEP' });

    await user.type(input, '01310100');
    await vi.waitFor(() => expect(onFound).toHaveBeenCalledTimes(1));
    await user.type(input, '{Backspace}0');

    await vi.waitFor(() => expect(onFound).toHaveBeenCalledTimes(2));
    expect(onFound).toHaveBeenLastCalledWith(expected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not look anything up before the ZIP code is complete', async () => {
    const { fetchMock, onFound, user } = setup(() => ({ status: 200, body: paulista }));

    await user.type(screen.getByRole('textbox', { name: 'CEP' }), '0131010');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onFound).not.toHaveBeenCalled();
  });

  it('says so when the ZIP code does not exist', async () => {
    const { onFound, user } = setup(() => ({ status: 200, body: { erro: 'true' } }));

    await user.type(screen.getByRole('textbox', { name: 'CEP' }), '99999999');

    expect(await screen.findByText(/CEP não encontrado/)).toBeInTheDocument();
    expect(onFound).not.toHaveBeenCalled();
  });

  it('tells the person to type the address when the service is down', async () => {
    const { user } = setup(() => ({ status: 503 }));

    await user.type(screen.getByRole('textbox', { name: 'CEP' }), '01310100');

    expect(await screen.findByText(/Preencha o endereço à mão/)).toBeInTheDocument();
  });

  it('finds the ZIP code from the street and fills the address with the chosen result', async () => {
    const { fetchMock, onFound, user } = setup(() => ({
      status: 200,
      body: [paulista, { ...paulista, cep: '01311-000', logradouro: 'Avenida Paulista Norte' }],
    }));

    await user.click(screen.getByRole('button', { name: 'Não sei o CEP' }));
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDisabled();

    await chooseOption(user, screen.getByRole('button', { name: /Estado/ }), 'SP');
    await user.type(screen.getByRole('textbox', { name: 'Cidade' }), 'São Paulo');
    await user.type(screen.getByRole('textbox', { name: 'Rua ou avenida' }), 'Paulista{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    await user.click(await screen.findByRole('button', { name: /Avenida Paulista Norte/ }));

    expect(onFound).toHaveBeenCalledWith({ ...expected, cep: '01311-000', street: 'Avenida Paulista Norte' });
  });

  it('says when the search finds nothing', async () => {
    const { user } = setup(() => ({ status: 200, body: [] }));

    await user.click(screen.getByRole('button', { name: 'Não sei o CEP' }));
    await chooseOption(user, screen.getByRole('button', { name: /Estado/ }), 'SP');
    await user.type(screen.getByRole('textbox', { name: 'Cidade' }), 'Nowhere');
    await user.type(screen.getByRole('textbox', { name: 'Rua ou avenida' }), 'Nothing');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByText(/Nenhum endereço encontrado/)).toBeInTheDocument();
  });
});
