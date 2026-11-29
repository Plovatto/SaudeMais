import { act, renderHook } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { useFormSubmit } from './useFormSubmit';

function setup() {
  return renderHook(() => {
    const form = useForm<{ email: string }>({ defaultValues: { email: '' } });
    return { form, submit: useFormSubmit(form, ['email']) };
  });
}

const emailError = (result: ReturnType<typeof setup>['result']) =>
  result.current.form.getFieldState('email').error?.message;

afterEach(async () => {
  await act(() => i18n.changeLanguage('pt'));
});

describe('useFormSubmit local errors', () => {
  it('translates a front-made error again each time the language changes', async () => {
    const { result } = setup();
    act(() => result.current.submit.setLocalError('email', 'common:validation.emailRequired'));
    expect(emailError(result)).toBe('Informe seu e-mail.');

    await act(() => i18n.changeLanguage('en'));
    expect(emailError(result)).toBe(i18n.t('common:validation.emailRequired'));
    expect(emailError(result)).not.toBe('Informe seu e-mail.');

    await act(() => i18n.changeLanguage('pt'));
    expect(emailError(result)).toBe('Informe seu e-mail.');
  });

  it('leaves an error that was replaced in the meantime', async () => {
    const { result } = setup();
    act(() => result.current.submit.setLocalError('email', 'common:validation.emailRequired'));
    act(() => result.current.form.setError('email', { message: 'API' }));

    await act(() => i18n.changeLanguage('en'));

    expect(emailError(result)).toBe('API');
  });
});
