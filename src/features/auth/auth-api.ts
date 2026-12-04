import { apiFetch, type ResponseOf } from '@lib/api/api-fetch';
import type { EmailLinkValues, LoginValues, RegisterBody, ResetPasswordValues } from './auth-schemas';
import { clearSignUpKey, readSignUpKey, saveSignUpKey } from './sign-up-key-store';

export function login(values: LoginValues) {
  return apiFetch('post', '/api/users/login', { body: values });
}

export async function register({ acceptTerms: _accepted, ...values }: RegisterBody) {
  const receipt: ResponseOf<'/api/users/register', 'post'> | undefined = await apiFetch(
    'post',
    '/api/users/register',
    { body: { ...values, acceptTerms: true } },
  );
  if (receipt) saveSignUpKey(receipt.requestKey);
  return receipt;
}

export function requestPasswordReset(body: EmailLinkValues) {
  return apiFetch('post', '/api/password-reset/request', { body });
}

export function confirmPasswordReset(token: string, values: ResetPasswordValues) {
  return apiFetch('post', '/api/password-reset/confirm', { body: { token, ...values } });
}

export async function verifyEmail(token: string) {
  const requestKey = readSignUpKey();
  const session = await apiFetch('post', '/api/users/verify-email', {
    body: { token, ...(requestKey !== null && { requestKey }) },
  });
  clearSignUpKey();
  return session;
}

export function previewAttendance(token: string) {
  return apiFetch('post', '/api/attendance/preview', { body: { token } });
}

export function confirmAttendance(token: string) {
  return apiFetch('post', '/api/attendance/confirm', { body: { token } });
}

export function cancelAttendance(token: string, reason: string) {
  return apiFetch('post', '/api/attendance/cancel', { body: { token, ...(reason && { reason }) } });
}
