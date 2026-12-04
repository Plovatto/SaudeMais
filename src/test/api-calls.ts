import type { ApiCall } from '@/test/render-app';

export const callsTo = (calls: ApiCall[], path: string, method?: string) =>
  calls.filter((call) => call.url.pathname === path && (method === undefined || call.method === method));
