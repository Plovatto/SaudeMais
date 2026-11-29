import { apiFetch, type ResponseOf } from '@lib/api/api-fetch';
import type { paths } from '@lib/api/schema';

export type AuditLogPage = ResponseOf<'/api/admin/audit-logs', 'get'>;

export type AuditLog = AuditLogPage['items'][number];

type AuditQuery = NonNullable<paths['/api/admin/audit-logs']['get']['parameters']['query']>;

export type AuditAction = NonNullable<AuditQuery['action']>;

export interface AuditFilters {
  from: string;
  to: string;
  action: AuditAction | undefined;
  entityType: string;
}

export const AUDIT_PAGE_SIZE = 10;

export const fetchAuditLogs = (
  { from, to, action, entityType }: AuditFilters,
  cursor: string | undefined,
  signal: AbortSignal,
  limit = AUDIT_PAGE_SIZE,
) =>
  apiFetch('get', '/api/admin/audit-logs', {
    query: {
      from: from || undefined,
      to: to || undefined,
      action,
      entityType: entityType || undefined,
      cursor,
      limit,
    },
    signal,
  });
