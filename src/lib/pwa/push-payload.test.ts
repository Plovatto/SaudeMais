import { describe, expect, it } from 'vitest';
import {
  notificationClickUrl,
  notificationContent,
  notificationTag,
  notificationTarget,
  parsePushPayload,
} from './push-payload';

const payload = {
  v: 1,
  id: null,
  type: 'booking_decision',
  title: 'Consulta confirmada',
  body: 'Sua consulta foi confirmada.',
  lang: 'pt',
  role: 'patient',
  bookingId: 'b-1',
  createdAt: '2026-12-03T12:00:00.000Z',
};

describe('parsePushPayload', () => {
  it('reads a complete payload', () => {
    expect(parsePushPayload(payload)).toEqual({
      v: 1,
      id: null,
      type: 'booking_decision',
      title: 'Consulta confirmada',
      body: 'Sua consulta foi confirmada.',
      lang: 'pt',
      role: 'patient',
      bookingId: 'b-1',
      createdAt: '2026-12-03T12:00:00.000Z',
    });
  });

  it('falls back on missing optional fields', () => {
    expect(parsePushPayload({ title: 'Aviso', body: '', lang: 'fr', role: 'robot' })).toMatchObject({
      type: 'notification',
      lang: null,
      role: 'patient',
      id: null,
      bookingId: null,
      createdAt: null,
    });
  });

  it.each([null, undefined, 'text', 42, {}, { title: 'Aviso' }, { title: '', body: 'x' }, { body: 'x' }])(
    'rejects %j',
    (raw) => {
      expect(parsePushPayload(raw)).toBeNull();
    },
  );
});

describe('notificationTag', () => {
  it('uses the id when there is one', () => {
    const parsed = parsePushPayload({ ...payload, id: 'n-1' });
    expect(parsed && notificationTag(parsed)).toBe('n-1');
  });

  it('tells distinct notices apart by booking or by time', () => {
    const withBooking = parsePushPayload(payload);
    const withoutBooking = parsePushPayload({ ...payload, bookingId: null });
    expect(withBooking && notificationTag(withBooking)).toBe('booking_decision:b-1');
    expect(withoutBooking && notificationTag(withoutBooking)).toBe(
      'booking_decision:2026-12-03T12:00:00.000Z',
    );
  });
});

describe('notificationTarget', () => {
  it('opens the notifications of the role in the language of the notice', () => {
    expect(notificationTarget('patient', 'pt')).toBe('/notificacoes?perfil=paciente');
    expect(notificationTarget('doctor', 'en')).toBe('/en/notifications?role=doctor');
  });
});

describe('notificationContent', () => {
  it('shows the notice with the app icons and a stable tag', () => {
    const { title, options } = notificationContent(parsePushPayload(payload), 'en', 0);
    expect(title).toBe('Consulta confirmada');
    expect(options).toMatchObject({
      body: 'Sua consulta foi confirmada.',
      icon: '/icon-192.png',
      badge: '/badge-96.png',
      tag: 'booking_decision:b-1',
      renotify: true,
      lang: 'pt-BR',
      timestamp: Date.parse('2026-12-03T12:00:00.000Z'),
      data: { url: '/notificacoes?perfil=paciente', lang: 'pt' },
    });
  });

  it('shows generic text in the system language when the payload cannot be read', () => {
    const portuguese = notificationContent(null, 'pt', 123);
    const english = notificationContent(null, 'en', 123);
    expect(portuguese.title).toBe('Saúde+');
    expect(portuguese.options.body).toBe('Você tem uma nova notificação.');
    expect(english.options.body).toBe('You have a new notification.');
    expect(english.options.timestamp).toBe(123);
    expect(english.options.data).toEqual({ url: '/en/notifications?role=patient', lang: 'en' });
  });
});

describe('notificationClickUrl', () => {
  it('uses the address stored in the notification', () => {
    expect(notificationClickUrl({ url: '/en/notifications' }, 'pt')).toBe('/en/notifications');
  });

  it.each([undefined, null, {}, { url: 'https://evil.example' }, { url: 7 }])(
    'opens the notifications when the data is %j',
    (data) => {
      expect(notificationClickUrl(data, 'pt')).toBe('/notificacoes?perfil=paciente');
    },
  );
});
