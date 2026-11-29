import type { Role } from '@constants/areas';
import { apiFetch, type ResponseOf } from './api-fetch';

export type VisibleAnnouncement = ResponseOf<'/api/announcements', 'get'>['items'][number];

export const fetchVisibleAnnouncements = (role: Role, signal: AbortSignal) =>
  apiFetch('get', '/api/announcements', { query: { role }, signal });

export const dismissAnnouncement = (id: string) =>
  apiFetch('put', '/api/announcements/{id}/dismissal', { params: { id } });
