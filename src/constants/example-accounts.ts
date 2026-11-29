import type { ParseKeys } from 'i18next';
import type { Role } from './roles';

export interface ExampleAccount {
  label: ParseKeys<'auth'>;
  email: string;
  password: string;
  roles: readonly Role[];
}

export const EXAMPLE_PATIENT: ExampleAccount = {
  label: 'exampleAccounts.accounts.patient',
  email: 'paciente@saudemais.test',
  password: 'paciente-demo-123',
  roles: ['patient'],
};

export const EXAMPLE_DOCTOR: ExampleAccount = {
  label: 'exampleAccounts.accounts.doctor',
  email: 'medico@saudemais.test',
  password: 'medico-demo-123',
  roles: ['doctor', 'patient'],
};

export const EXAMPLE_ALL_PROFILES: ExampleAccount = {
  label: 'exampleAccounts.accounts.complete',
  email: 'admin@saudemais.com',
  password: 'completo-demo-123',
  roles: ['patient', 'doctor', 'admin'],
};

export const EXAMPLE_ACCOUNTS = [EXAMPLE_ALL_PROFILES] as const;
