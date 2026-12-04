export type QueryState = 'ready' | 'error' | 'loading';

export const queryState = (query: { isError: boolean }, ready: unknown): QueryState =>
  ready ? 'ready' : query.isError ? 'error' : 'loading';
