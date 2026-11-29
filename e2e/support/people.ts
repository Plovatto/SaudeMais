import { randomInt, randomUUID } from 'node:crypto';
import { formatCpf, withCheckDigits } from '../../src/lib/cpf';

export interface Person {
  fullName: string;
  email: string;
  password: string;
  cpf: string;
}

export function newPerson(role: string): Person {
  const id = randomUUID().slice(0, 8);
  return {
    fullName: `${role} Teste ${id}`,
    email: `e2e-${id}@saudemais.test`,
    password: `senha-e2e-${randomUUID()}`,
    cpf: formatCpf(withCheckDigits(String(randomInt(100_000_000, 1_000_000_000)))),
  };
}
