import { publicPageOf, type PublicPageKey } from '@config/site';
import { areas, type Role } from '@constants/areas';

const PUBLIC_ONLY: readonly PublicPageKey[] = ['home', 'login', 'register'];

export const ROLE_SELECT_PATH = '/perfis';

export const RETURN_TO_PARAM = 'destino';

const OFF_SITE_PATH = /\/\/|%2f|%5c/i;

export function safeReturnTo(value: string | null): string | null {
  if (!value?.startsWith('/') || /[\\\s]/.test(value)) return null;
  const path = value.split(/[?#]/)[0] ?? '';
  if (OFF_SITE_PATH.test(path)) return null;
  const page = publicPageOf(path)?.page.key;
  return page && PUBLIC_ONLY.includes(page) ? null : value;
}

export function homeFor(roles: readonly Role[], returnTo: string | null = null): string {
  const target = safeReturnTo(returnTo);
  if (target) return target;
  const [only] = roles;
  return roles.length === 1 && only ? areas[only].base : ROLE_SELECT_PATH;
}
