import { z } from 'zod';
import { cepDigits, formatCep } from './cep';

const ORIGIN = 'https://viacep.com.br/ws';

export const MIN_SEARCH_LENGTH = 3;

const entry = z.object({
  cep: z.string(),
  logradouro: z.string(),
  bairro: z.string(),
  localidade: z.string(),
  uf: z.string(),
});

const notFound = z.object({ erro: z.union([z.boolean(), z.string()]) });

export interface CepAddress {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  uf: string;
}

export interface AddressSearch {
  uf: string;
  city: string;
  street: string;
}

const toAddress = (value: z.infer<typeof entry>): CepAddress => ({
  cep: formatCep(value.cep),
  street: value.logradouro,
  neighborhood: value.bairro,
  city: value.localidade,
  uf: value.uf,
});

async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(`${ORIGIN}/${path}/json/`, { signal, referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`ViaCEP answered ${response.status}`);
  return response.json();
}

export async function findByCep(cep: string, signal: AbortSignal): Promise<CepAddress | null> {
  const body = await getJson(cepDigits(cep), signal);
  if (notFound.safeParse(body).success) return null;
  return toAddress(entry.parse(body));
}

export async function searchAddresses(
  { uf, city, street }: AddressSearch,
  signal: AbortSignal,
): Promise<CepAddress[]> {
  const path = [uf, city, street].map((part) => encodeURIComponent(part.trim())).join('/');
  return z
    .array(entry)
    .parse(await getJson(path, signal))
    .map(toAddress);
}

export function formatAddress({ street, neighborhood, city, uf, cep }: CepAddress): string {
  return [street, neighborhood, `${city} - ${uf}`, cep].filter(Boolean).join(', ');
}
