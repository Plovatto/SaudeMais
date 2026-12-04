import { describe, expect, it } from 'vitest';
import type { UserNotification } from '@lib/api/models';
import { i18n } from '@lib/i18n';
import { cancellerText, notificationTarget, notificationText } from './notifications';

const STARTS_AT = '2030-07-19T18:30:00.000Z';

const notification = (
  type: UserNotification['type'],
  params: UserNotification['params'] = { startsAt: STARTS_AT },
): UserNotification => ({
  id: 'n1',
  type,
  params,
  bookingId: 'b1',
  readAt: null,
  createdAt: STARTS_AT,
});

describe('notification texts', () => {
  it.each<[string, UserNotification['params'], string]>([
    ['admin', { startsAt: STARTS_AT, cancelledByRole: 'admin' }, ' pela administração.'],
    ['patient', { startsAt: STARTS_AT, cancelledByRole: 'patient' }, ' pelo paciente.'],
    ['no role', { startsAt: STARTS_AT }, '15:30 foi cancelada.'],
    ['an unknown role', { startsAt: STARTS_AT, cancelledByRole: 'toString' }, '15:30 foi cancelada.'],
  ])('names who cancelled with %s', (_case, params, ending) => {
    expect(notificationText(notification('appointment_cancelled', params)).body.endsWith(ending)).toBe(true);
  });

  it('titles a confirmation and a result like the prototype and uses short dates in the body', () => {
    expect(notificationText(notification('appointment_confirmed'))).toEqual({
      title: 'Consulta confirmada',
      body: 'Sua consulta de 19/07, 15:30 foi confirmada pelo médico.',
    });
    expect(notificationText(notification('exam_result_available'))).toEqual({
      title: 'Resultado disponível',
      body: 'O resultado do seu exame de 19/07 já pode ser consultado.',
    });
  });

  it('leaves out a missing or invalid date', () => {
    expect(notificationText(notification('appointment_confirmed', { startsAt: 'x' })).body).toBe(
      'Sua consulta foi confirmada pelo médico.',
    );
    expect(notificationText(notification('appointment_requested', {})).body).toBe(
      'Há um pedido de consulta aguardando sua confirmação.',
    );
  });

  it('names the issued document kind and falls back for an unknown one', () => {
    expect(
      notificationText(notification('document_issued', { startsAt: STARTS_AT, kind: 'certificate' })),
    ).toEqual({
      title: 'Novo documento da consulta',
      body: 'O médico emitiu um atestado da sua consulta de 19/07, 15:30. Baixe o PDF no detalhe do agendamento.',
    });
    expect(notificationText(notification('document_issued', { kind: 'toString' })).body).toBe(
      'O médico emitiu um documento da sua consulta. Baixe o PDF no detalhe do agendamento.',
    );
  });

  it('uses the account name for a new user', () => {
    expect(notificationText(notification('user_registered', { fullName: 'Ana Maria Silva' })).body).toBe(
      'Ana Maria Silva criou uma conta no Saúde+.',
    );
  });

  it('mentions the CPF conflict when the sign-up CPF was held', () => {
    expect(
      notificationText(notification('user_registered', { fullName: 'Ana Maria Silva', cpfHeld: true })).body,
    ).toBe(
      'Ana Maria Silva criou uma conta no Saúde+, mas o CPF já pertence a outra conta. Confira nos detalhes do usuário.',
    );
  });

  it('falls back to a generic text for an unknown type', () => {
    expect(notificationText(notification('brand_new' as UserNotification['type']))).toEqual({
      title: 'Novo aviso',
      body: 'Você recebeu um novo aviso.',
    });
  });
});

describe('notification texts in English', () => {
  it('follows the active language at call time', async () => {
    await i18n.changeLanguage('en');
    try {
      expect(notificationText(notification('appointment_confirmed'))).toEqual({
        title: 'Appointment confirmed',
        body: 'Your appointment on 07/19, 3:30 PM was confirmed by the doctor.',
      });
      expect(
        notificationText(
          notification('appointment_cancelled', { startsAt: STARTS_AT, cancelledByRole: 'admin' }),
        ).body,
      ).toBe('The appointment on 07/19, 3:30 PM was cancelled by the administration.');
      expect(notificationText(notification('user_registered', {})).body).toBe(
        'Someone created an account on Saúde+.',
      );
      expect(cancellerText('doctor')).toBe('by the doctor');
    } finally {
      await i18n.changeLanguage('pt');
    }
    expect(cancellerText('doctor')).toBe('pelo médico');
  });
});

describe('notification targets', () => {
  it.each<[UserNotification['type'], 'patient' | 'doctor' | 'admin', string]>([
    ['appointment_confirmed', 'patient', '/paciente/agendamentos'],
    ['appointment_cancelled', 'patient', '/paciente/agendamentos?aba=realizados'],
    ['appointment_expired', 'patient', '/paciente/agendamentos?aba=realizados'],
    ['exam_result_available', 'patient', '/paciente/exames/b1/resultado'],
    ['appointment_requested', 'doctor', '/medico/agenda?aba=consultas&situacao=a-confirmar'],
    ['appointment_rescheduled', 'doctor', '/medico/agenda?aba=consultas&situacao=a-confirmar'],
    ['appointment_cancelled_by_patient', 'doctor', '/medico/agenda?aba=consultas&situacao=historico'],
    ['appointment_cancelled', 'doctor', '/medico/agenda?aba=consultas&situacao=historico'],
    ['user_registered', 'admin', '/admin/usuarios'],
    ['document_issued', 'patient', '/paciente/agendamentos?aba=realizados&id=b1'],
    ['brand_new' as UserNotification['type'], 'doctor', '/medico'],
  ])('opens %s for the %s at %s', (type, role, target) => {
    expect(notificationTarget(notification(type), role)).toBe(target);
  });

  it('opens the panel of the new user when the notice names the account', () => {
    expect(
      notificationTarget(notification('user_registered', { userId: 'u1', fullName: 'Ana' }), 'admin'),
    ).toBe('/admin/usuarios?usuario=u1');
  });

  it('falls back to the past bookings for a result without a booking', () => {
    expect(notificationTarget({ ...notification('exam_result_available'), bookingId: null }, 'patient')).toBe(
      '/paciente/agendamentos?aba=realizados',
    );
  });
});
