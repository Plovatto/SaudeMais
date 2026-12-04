import { apiFetch, type BodyOf } from './api-fetch';

export type ProfileBody = BodyOf<'/api/me', 'patch'>;

export function updateProfile(body: ProfileBody) {
  return apiFetch('patch', '/api/me', { body });
}
