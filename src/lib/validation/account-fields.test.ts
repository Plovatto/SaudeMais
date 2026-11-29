import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { i18n } from '@lib/i18n';
import { confirmationMatches, emailField, newPasswordFields, PASSWORD_MAX } from './account-fields';
import { freeText } from './text';

const firstMessage = (result: { error?: { issues: { message: string }[] } | undefined }) =>
  result.error?.issues[0]?.message;

const passwords = z.object(newPasswordFields).refine(...confirmationMatches);

afterEach(async () => {
  await i18n.changeLanguage('pt');
});

describe('account field messages', () => {
  it('are resolved in the language active at validation time', async () => {
    expect(firstMessage(emailField.safeParse(''))).toBe('Informe seu e-mail.');

    await i18n.changeLanguage('en');

    expect(firstMessage(emailField.safeParse(''))).toBe('Enter your email.');
    expect(firstMessage(emailField.safeParse('ana'))).toBe('Enter a valid email.');
    expect(firstMessage(passwords.safeParse({ password: 'curta', passwordConfirmation: 'curta' }))).toBe(
      'The password must have at least 8 characters.',
    );
    expect(
      firstMessage(
        passwords.safeParse({ password: 'a'.repeat(PASSWORD_MAX + 1), passwordConfirmation: 'x' }),
      ),
    ).toBe(`The password can have up to ${PASSWORD_MAX} characters.`);
    expect(
      firstMessage(
        passwords.safeParse({ password: 'senha-segura-1', passwordConfirmation: 'outra-senha-1' }),
      ),
    ).toBe('The passwords do not match.');
    expect(firstMessage(freeText(3).safeParse('abcd'))).toBe('Use up to 3 characters.');
  });
});
