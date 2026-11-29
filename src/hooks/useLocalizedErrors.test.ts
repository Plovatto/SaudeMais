import { act, renderHook } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { useLocalizedErrors } from './useLocalizedErrors';

const message = () => i18n.t('common:validation.emailRequired');

function setup() {
  return renderHook(() => {
    const form = useForm<{ email: string }>({ defaultValues: { email: '' } });
    return { form, setLocalizedError: useLocalizedErrors(form) };
  });
}

afterEach(async () => {
  await act(() => i18n.changeLanguage('pt'));
});

describe('useLocalizedErrors', () => {
  it('translates a front-made error again when the language changes', async () => {
    const { result } = setup();
    act(() => result.current.setLocalizedError('email', message));
    expect(result.current.form.getFieldState('email').error?.message).toBe('Informe seu e-mail.');

    await act(() => i18n.changeLanguage('en'));

    expect(result.current.form.getFieldState('email').error?.message).toBe(message());
    expect(message()).not.toBe('Informe seu e-mail.');
  });

  it('leaves an error that was replaced in the meantime', async () => {
    const { result } = setup();
    act(() => result.current.setLocalizedError('email', message));
    act(() => result.current.form.setError('email', { message: 'API' }));

    await act(() => i18n.changeLanguage('en'));

    expect(result.current.form.getFieldState('email').error?.message).toBe('API');
  });
});
