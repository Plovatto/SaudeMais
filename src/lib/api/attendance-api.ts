import { apiFetch } from './api-fetch';

export const confirmOwnAttendance = (id: string, startsAt: string) =>
  apiFetch('post', '/api/patient/bookings/{id}/attendance', { params: { id }, body: { startsAt } });
