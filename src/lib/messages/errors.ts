import { ApiError } from '@lib/api/api-error';
import { i18n } from '@lib/i18n';
import type errors from '@/locales/pt/errors.json';

type ErrorCode = keyof typeof errors.codes;

const isErrorCode = (code: string): code is ErrorCode => i18n.exists(`errors:codes.${code}`);

export const errorCodeKey = (code: string) =>
  isErrorCode(code) ? (`errors:codes.${code}` as const) : undefined;

export const genericErrorMessage = () => i18n.t('errors:generic');

export const noLinkMessage = () => i18n.t('errors:noLink');

const sharedMessages: Readonly<Record<string, () => string>> = {
  FORBIDDEN_NO_LINK: noLinkMessage,
  INTERNAL_ERROR: genericErrorMessage,
  INVALID_RESPONSE: genericErrorMessage,
};

export type MessageOverrides = Readonly<Record<string, string>>;

export function messageFor(code: string, overrides: MessageOverrides = {}): string | undefined {
  if (Object.hasOwn(overrides, code)) return overrides[code];
  if (Object.hasOwn(sharedMessages, code)) return sharedMessages[code]?.();
  return isErrorCode(code) ? i18n.t(`errors:codes.${code}`) : undefined;
}

export function errorMessage(error: unknown, overrides: MessageOverrides = {}): string {
  if (!(error instanceof ApiError)) return genericErrorMessage();
  return messageFor(error.code, overrides) ?? (error.message || genericErrorMessage());
}
