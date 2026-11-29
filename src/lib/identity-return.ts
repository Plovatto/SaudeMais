const RETURN_KEY = 'completeIdentityFor';

export const identityReturnState = (path: string) => ({ [RETURN_KEY]: path });

export function returnPathOf(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !(RETURN_KEY in state)) return null;
  const path: unknown = (state as Record<string, unknown>)[RETURN_KEY];
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : null;
}
