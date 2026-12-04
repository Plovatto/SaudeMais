import { request } from '@playwright/test';
import type { components } from '../../src/lib/api/schema';
import { addDays, todayInSaoPaulo } from '../../src/lib/date';
import { API_URL } from './env';
import { confirmationToken } from './mail-log';
import type { Person } from './people';

type Schemas = components['schemas'];

interface CallOptions {
  token?: string;
  data?: unknown;
  params?: Record<string, string>;
}

const AVAILABILITY_DAYS = 30;
const MAX_PAGE_SIZE = 50;
const NO_CONTENT = 204;

async function call<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH',
  path: string,
  { token, data, params }: CallOptions = {},
) {
  const context = await request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: token ? { authorization: `Bearer ${token}` } : {},
  });
  try {
    const response = await context.fetch(path, { method, data, ...(params && { params }) });
    if (!response.ok())
      throw new Error(`${method} ${path} answered ${response.status()}: ${await response.text()}`);
    return (response.status() === NO_CONTENT ? undefined : await response.json()) as T;
  } finally {
    await context.dispose();
  }
}

export const api = {
  login: async ({ email, password }: Pick<Person, 'email' | 'password'>) =>
    (
      await call<Schemas['LoginResponse']>('POST', '/api/users/login', {
        data: { email, password, remember: true },
      })
    ).token,
  register: async ({ fullName, email, password, cpf }: Person) => {
    const { requestKey } = await call<Schemas['SignUpReceipt']>('POST', '/api/users/register', {
      data: {
        fullName,
        email,
        cpf,
        sex: 'female',
        birthDate: '1990-01-01',
        password,
        passwordConfirmation: password,
        acceptTerms: true,
      },
    });
    return call<Schemas['LoginResponse']>('POST', '/api/users/verify-email', {
      data: { token: await confirmationToken(email), requestKey },
    });
  },
  doctor: async (token: string, fullName: string) => {
    const page = await call<Schemas['DoctorPage']>('GET', '/api/doctors', {
      token,
      params: { search: fullName },
    });
    const doctor = page.items.find((item) => item.fullName === fullName);
    if (!doctor) throw new Error(`Doctor ${fullName} not found`);
    return doctor;
  },
  firstFreeSlot: async (token: string, doctorId: string) => {
    const from = todayInSaoPaulo();
    const [{ days }, { items: bookings }] = await Promise.all([
      call<Schemas['DoctorAvailability']>('GET', `/api/doctors/${doctorId}/availability`, {
        token,
        params: { from, to: addDays(from, AVAILABILITY_DAYS) },
      }),
      call<Schemas['PatientBookingPage']>('GET', '/api/patient/bookings', {
        token,
        params: { scope: 'upcoming', pageSize: String(MAX_PAGE_SIZE) },
      }),
    ]);
    const overlapsBooking = (slot: { startsAt: string; endsAt: string }) =>
      bookings.some(
        (booking) =>
          Date.parse(slot.startsAt) < Date.parse(booking.endsAt) &&
          Date.parse(booking.startsAt) < Date.parse(slot.endsAt),
      );
    const slot = days.flatMap((day) => day.slots).find((free) => !overlapsBooking(free));
    if (!slot) throw new Error(`Doctor ${doctorId} has no slot free for the patient`);
    return slot.startsAt;
  },
  bookAppointment: (token: string, data: Schemas['BookAppointmentRequest']) =>
    call<Schemas['Appointment']>('POST', '/api/appointments', { token, data }),
  unreadCount: async (token: string, role: 'patient' | 'doctor') =>
    (
      await call<Schemas['UnreadNotificationCount']>('GET', '/api/notifications/unread-count', {
        token,
        params: { role },
      })
    ).count,
  me: (token: string) => call<Schemas['Profile']>('GET', '/api/me', { token }),
  setLocale: (
    token: string,
    locale: NonNullable<Schemas['UpdateProfileRequest']['locale']>,
    localeChosen: boolean,
  ) => call<Schemas['Profile']>('PATCH', '/api/me', { token, data: { locale, localeChosen } }),
  saveSchedule: (token: string, data: Schemas['SaveDoctorScheduleRequest']) =>
    call<Schemas['SavedDoctorSchedule']>('PUT', '/api/doctor/schedule', { token, data }),
  raiseActiveLimits: async (token: string) => {
    const { updatedAt: _updatedAt, ...policy } = await call<Schemas['Policy']>('GET', '/api/admin/policy', {
      token,
    });
    return call<Schemas['Policy']>('PUT', '/api/admin/policy', {
      token,
      data: { ...policy, maxActiveBookings: 50, maxActiveAppointments: 50, maxActiveExams: 50 },
    });
  },
};
