import { describe, expect, it } from 'vitest';
import { ApiError } from '@lib/api/api-error';
import { i18n } from '@lib/i18n';
import { errorMessage, genericErrorMessage, messageFor, noLinkMessage } from './errors';

describe('errorMessage', () => {
  it('chooses the text by the error code', () => {
    expect(errorMessage(new ApiError(409, 'EMAIL_TAKEN', 'Email already registered'))).toBe(
      'Este e-mail já está cadastrado.',
    );
    expect(errorMessage(new ApiError(0, 'NETWORK_ERROR', ''))).toBe(
      'Não foi possível conectar. Verifique sua internet e tente de novo.',
    );
  });

  it('falls back to the API message for codes it does not know', () => {
    expect(errorMessage(new ApiError(422, 'BRAND_NEW_CODE', 'Este horário acabou de ser ocupado.'))).toBe(
      'Este horário acabou de ser ocupado.',
    );
  });

  it('does not mistake built-in object keys for known codes', () => {
    expect(errorMessage(new ApiError(400, 'constructor', 'Texto da API.'))).toBe('Texto da API.');
  });

  it('uses a generic text when there is nothing better', () => {
    expect(errorMessage(new ApiError(400, 'UNKNOWN_ERROR', ''))).toBe(genericErrorMessage());
    expect(errorMessage(new Error('boom'))).toBe(genericErrorMessage());
  });
});

describe('error texts in English', () => {
  it('follows the active language at call time', async () => {
    await i18n.changeLanguage('en');
    try {
      expect(errorMessage(new ApiError(409, 'EMAIL_TAKEN', ''))).toBe('This e-mail is already registered.');
      expect(errorMessage(new Error('boom'))).toBe('Something went wrong. Please try again in a moment.');
      expect(messageFor('FORBIDDEN_NO_LINK')).toBe(noLinkMessage());
      expect(noLinkMessage()).toMatch(/^You can only see the results/);
    } finally {
      await i18n.changeLanguage('pt');
    }
    expect(genericErrorMessage()).toBe('Algo deu errado. Tente de novo em instantes.');
  });
});
