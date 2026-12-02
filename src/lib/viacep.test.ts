import { afterEach, describe, expect, it, vi } from 'vitest';
import { findByCep, formatAddress, searchAddresses, type CepAddress } from './viacep';

const paulista = {
  cep: '01310-100',
  logradouro: 'Avenida Paulista',
  bairro: 'Bela Vista',
  localidade: 'São Paulo',
  uf: 'SP',
};

const stubFetch = (status: number, body: unknown) => {
  const fetchMock = vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const signal = new AbortController().signal;

afterEach(() => vi.unstubAllGlobals());

describe('viacep', () => {
  it('looks a ZIP code up by its digits', async () => {
    const fetchMock = stubFetch(200, paulista);

    await expect(findByCep('01310-100', signal)).resolves.toEqual({
      cep: '01310-100',
      street: 'Avenida Paulista',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      uf: 'SP',
    });
    expect(fetchMock).toHaveBeenCalledWith('https://viacep.com.br/ws/01310100/json/', {
      signal,
      referrerPolicy: 'no-referrer',
    });
  });

  it('answers null when the ZIP code does not exist', async () => {
    stubFetch(200, { erro: 'true' });

    await expect(findByCep('99999-999', signal)).resolves.toBeNull();
  });

  it('fails when the service is down', async () => {
    stubFetch(503, {});

    await expect(findByCep('01310-100', signal)).rejects.toThrow(/503/);
  });

  it('searches by state, city and street, encoding what was typed', async () => {
    const fetchMock = stubFetch(200, [paulista]);

    const found = await searchAddresses({ uf: 'SP', city: ' São Paulo ', street: 'Av. Paulista' }, signal);

    expect(found).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://viacep.com.br/ws/SP/S%C3%A3o%20Paulo/Av.%20Paulista/json/',
      { signal, referrerPolicy: 'no-referrer' },
    );
  });

  it('answers an empty list when nothing matches the search', async () => {
    stubFetch(200, []);

    await expect(searchAddresses({ uf: 'SP', city: 'Nowhere', street: 'Nothing' }, signal)).resolves.toEqual(
      [],
    );
  });

  it('writes the address as one line, skipping what is missing', () => {
    const address: CepAddress = {
      cep: '01310-100',
      street: 'Avenida Paulista',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      uf: 'SP',
    };

    expect(formatAddress(address)).toBe('Avenida Paulista, Bela Vista, São Paulo - SP, 01310-100');
    expect(formatAddress({ ...address, street: '', neighborhood: '' })).toBe('São Paulo - SP, 01310-100');
  });
});
