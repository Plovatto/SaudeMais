import { areas, type Role } from '@constants/areas';

const PUBLIC_ONLY = ['/login', '/cadastro'];

export const ROLE_SELECT_PATH = '/perfis';

export function safeReturnTo(value: string | null): string | null {
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\\s]/.test(value)) return null;
  const path = value.split(/[?#]/)[0] ?? '';
  return PUBLIC_ONLY.includes(path) ? null : value;
}

export function homeFor(roles: readonly Role[], returnTo: string | null = null): string {
  const target = safeReturnTo(returnTo);
  if (target) return target;
  const [only] = roles;
  return roles.length === 1 && only ? areas[only].base : ROLE_SELECT_PATH;
}
