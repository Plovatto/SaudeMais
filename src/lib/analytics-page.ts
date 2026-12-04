import type { Params } from 'react-router';
import { canonicalPath, canonicalSearchParams, PRIVATE_PATHS } from '@config/site';
import { RETURN_TO_PARAM } from '@lib/auth/return-to';

const SPLAT = '*';

function decoded(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function paramNameOf(segment: string, params: Params): string | undefined {
  const value = decoded(segment);
  return Object.entries(params).find(([name, candidate]) => name !== SPLAT && candidate === value)?.[0];
}

export function analyticsPath(pathname: string, params: Params): string {
  const segments = canonicalPath(pathname).split('/');
  const splat = params[SPLAT];
  const kept =
    splat === undefined
      ? segments
      : segments.slice(0, Math.max(1, segments.length - splat.split('/').length));
  const labelled = kept.map((segment) => {
    const name = segment ? paramNameOf(segment, params) : undefined;
    return name ? `:${name}` : segment;
  });
  return (splat === undefined ? labelled : [...labelled, SPLAT]).join('/') || '/';
}

export function isSensitivePage(pathname: string, search: string): boolean {
  const path = canonicalPath(pathname);
  const privateArea = PRIVATE_PATHS.some((prefix) =>
    prefix.endsWith('/') ? path === prefix.slice(0, -1) || path.startsWith(prefix) : path === prefix,
  );
  return privateArea || canonicalSearchParams(new URLSearchParams(search)).has(RETURN_TO_PARAM);
}
