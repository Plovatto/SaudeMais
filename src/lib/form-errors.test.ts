import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@lib/api/api-error';
import { apiAlertMessage, setApiFieldErrors } from './form-errors';

type Values = { email: string; phone: string };

describe('form API errors', () => {
  it('puts each known field error on its field and focuses only the first one', () => {
    const setError = vi.fn();
    const error = new ApiError(400, 'VALIDATION_ERROR', 'Dados inválidos.', {
      email: 'E-mail inválido.',
      phone: 'Telefone inválido.',
    });

    setApiFieldErrors<Values>(error, setError, ['email', 'phone']);

    expect(apiAlertMessage<Values>(error, ['email', 'phone'])).toBeNull();
    expect(setError).toHaveBeenNthCalledWith(
      1,
      'email',
      { message: 'E-mail inválido.' },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenNthCalledWith(
      2,
      'phone',
      { message: 'Telefone inválido.' },
      { shouldFocus: false },
    );
  });

  it('shows the message of a field the form does not have instead of a generic text', () => {
    const setError = vi.fn();
    const error = new ApiError(400, 'VALIDATION_ERROR', 'Dados inválidos.', {
      _root: 'Envie o nome ou o telefone.',
    });

    setApiFieldErrors<Values>(error, setError, ['email', 'phone']);

    expect(apiAlertMessage<Values>(error, ['email', 'phone'])).toBe('Envie o nome ou o telefone.');
    expect(setError).not.toHaveBeenCalled();
  });

  it('prefers the text for a known error code over the message of a field the form does not have', () => {
    const error = new ApiError(422, 'ACTIVE_LIMIT', 'Limite atingido.', { _root: 'Limite atingido.' });

    expect(apiAlertMessage<Values>(error, ['email'])).toMatch(/limite de agendamentos ativos/);
  });

  it('falls back to the text for the error code when there are no field errors', () => {
    const error = new ApiError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha incorretos.');

    expect(apiAlertMessage<Values>(error, ['email'])).toBeTruthy();
  });
});
