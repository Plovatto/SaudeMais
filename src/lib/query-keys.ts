import type { AddressSearch } from './viacep';

export const queryKeys = {
  health: ['health'] as const,
  session: ['session'] as const,
  sessions: ['sessions'] as const,
  emailPreferences: ['email-preferences'] as const,
  consents: ['consents'] as const,
  push: {
    config: ['push', 'config'] as const,
    subscription: ['push', 'subscription'] as const,
  },
  adminHome: ['admin-home'] as const,
  adminReport: (period: object) => ['admin-report', period] as const,
  adminInsights: (period: object) => ['admin-insights', period] as const,
  adminOperations: (period: object) => ['admin-operations', period] as const,
  adminAudit: (filters: object) => ['admin-audit', filters] as const,
  announcements: {
    all: ['announcements'] as const,
    visible: (role: string) => ['announcements', role] as const,
    reach: (audience: object) => ['announcements', 'reach', audience] as const,
  },
  doctorSchedule: ['doctor-schedule'] as const,
  doctorTimeOff: ['doctor-time-off'] as const,
  doctorClosures: ['doctor-closures'] as const,
  adminUsers: {
    all: ['admin-users'] as const,
    lists: ['admin-users', 'list'] as const,
    list: (params: object) => ['admin-users', 'list', params] as const,
    detail: (id: string) => ['admin-users', 'detail', id] as const,
    impact: (id: string) => ['admin-users', 'impact', id] as const,
  },
  booking: {
    doctorLists: ['booking', 'doctors'] as const,
    doctors: (specialtyId: string, search = '') => ['booking', 'doctors', specialtyId, search] as const,
    doctor: (id: string) => ['booking', 'doctors', 'one', id] as const,
    availabilities: ['booking', 'availability'] as const,
    availability: (doctorId: string, rescheduling = '') =>
      ['booking', 'availability', doctorId, rescheduling] as const,
    examAvailability: (unitId: string, examTypeId: string, rescheduling = '') =>
      ['booking', 'availability', 'exam', unitId, examTypeId, rescheduling] as const,
  },
  patient: {
    all: ['patient'] as const,
    home: ['patient', 'home'] as const,
    bookings: (params: object) => ['patient', 'bookings', params] as const,
    booking: (kind: string, id: string) => ['patient', 'booking', kind, id] as const,
    bookingById: (id: string) => ['patient', 'booking', id] as const,
    examResult: (bookingId: string) => ['patient', 'exam-result', bookingId] as const,
    examResults: (params: object) => ['patient', 'exam-results', params] as const,
    carePlan: ['patient', 'care-plan'] as const,
    health: ['patient', 'health'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    unread: (role: string) => ['notifications', 'unread', role] as const,
    list: (role: string, params: object) => ['notifications', 'list', role, params] as const,
  },
  doctor: {
    all: ['doctor'] as const,
    home: ['doctor', 'home'] as const,
    appointments: (params: object) => ['doctor', 'appointments', params] as const,
    range: (from: string, to: string) => ['doctor', 'range', from, to] as const,
    patientResults: (patientId: string, page: number) =>
      ['doctor', 'patient-results', patientId, page] as const,
    patientSummary: (patientId: string) => ['doctor', 'patient-summary', patientId] as const,
    patientEncounters: (patientId: string, filter: string, cursor: string) =>
      ['doctor', 'patient-encounters', patientId, filter, cursor] as const,
    patientExams: (patientId: string, status: string, cursor: string) =>
      ['doctor', 'patient-exams', patientId, status, cursor] as const,
    insights: (days: string) => ['doctor', 'insights', days] as const,
    visitRecord: (appointmentId: string) => ['doctor', 'visit-record', appointmentId] as const,
    noteHistory: (appointmentId: string) => ['doctor', 'note-history', appointmentId] as const,
    patientEncounterLists: ['doctor', 'patient-encounters'] as const,
    clinicalSummaries: ['doctor', 'clinical-summary'] as const,
    clinicalSummary: (patientId: string) => ['doctor', 'clinical-summary', patientId] as const,
    icdSearch: (search: string) => ['doctor', 'icd-search', search] as const,
  },
  documents: {
    all: ['documents'] as const,
    appointment: (appointmentId: string, page: number) =>
      ['documents', 'appointment', appointmentId, page] as const,
    appointmentAll: (appointmentId: string) => ['documents', 'appointment', appointmentId] as const,
    booking: (bookingId: string, page: number) => ['documents', 'booking', bookingId, page] as const,
    verify: (code: string) => ['documents', 'verify', code] as const,
  },
  assistant: {
    all: ['assistant'] as const,
    state: (mode: string, role: string) => ['assistant', 'state', mode, role] as const,
    summary: (from: string, to: string, language: string) =>
      ['assistant', 'summary', from, to, language] as const,
  },
  catalog: {
    all: ['catalog'] as const,
    specialties: ['catalog', 'specialties'] as const,
    units: ['catalog', 'units'] as const,
    examTypes: ['catalog', 'exam-types'] as const,
    offers: ['catalog', 'offers'] as const,
    policy: ['catalog', 'policy'] as const,
    integrations: ['catalog', 'integrations'] as const,
    announcements: ['catalog', 'announcements'] as const,
    closures: ['catalog', 'closures'] as const,
    holidays: (year: number) => ['catalog', 'closures', 'holidays', year] as const,
    activeSpecialties: ['catalog', 'active-specialties'] as const,
    activeUnits: ['catalog', 'active-units'] as const,
    activeUnitsFor: (examTypeId: string) => ['catalog', 'active-units', examTypeId] as const,
    activeExamTypes: ['catalog', 'active-exam-types'] as const,
  },
  address: {
    cep: (cep: string) => ['address', 'cep', cep] as const,
    search: (params: AddressSearch) => ['address', 'search', params] as const,
  },
};
