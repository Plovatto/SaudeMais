import type { AdminInsights, AdminOperations, AdminReport } from '@components/reports/reports-api';

export const reportCounts = {
  total: 40,
  pending: 3,
  confirmed: 8,
  awaitingRecord: 2,
  completed: 18,
  noShow: 2,
  cancelled: 6,
  expired: 1,
  lateCancellations: 2,
  cancelledBy: { patient: 4, doctor: 1, admin: 0, system: 1 },
};

const point = (start: string, completed: number) => ({
  start,
  total: completed + 4,
  pending: 1,
  confirmed: 1,
  awaitingRecord: 0,
  completed,
  noShow: 1,
  cancelled: 1,
  expired: 0,
});

export function adminReport(overrides: Partial<AdminReport> = {}): AdminReport {
  return {
    period: { from: '2026-10-17', to: '2026-11-15', granularity: 'day' },
    appointments: { ...reportCounts, noShowRate: 0.1 },
    exams: {
      ...reportCounts,
      total: 12,
      pending: 0,
      noShow: 0,
      expired: 0,
      completed: 7,
      lateCancellations: 1,
      cancelledBy: { patient: 2, doctor: 0, admin: 1, system: 0 },
    },
    series: [point('2026-11-14', 3), point('2026-11-15', 5)],
    topSpecialties: [
      { id: 's1', name: 'Cardiologia', total: 12 },
      { id: 's2', name: 'Dermatologia', total: 7 },
    ],
    topExamTypes: [{ id: 'e1', name: 'Hemograma', total: 9 }],
    ...overrides,
  };
}

export const emptyReport = () => {
  const empty = { ...reportCounts, total: 0, completed: 0, cancelled: 0 };
  return adminReport({
    appointments: { ...empty, noShowRate: null },
    exams: empty,
    topSpecialties: [],
    topExamTypes: [],
  });
};

export function adminInsights(overrides: Partial<AdminInsights> = {}): AdminInsights {
  return {
    period: { from: '2026-10-17', to: '2026-11-15', granularity: 'day' },
    heatmap: [
      { weekday: 1, hour: 9, total: 12 },
      { weekday: 1, hour: 10, total: 4 },
      { weekday: 3, hour: 14, total: 6 },
      { weekday: 6, hour: 8, total: 1 },
    ],
    leadTime: {
      sameDay: 5,
      upTo3Days: 9,
      upTo7Days: 14,
      upTo14Days: 7,
      upTo30Days: 3,
      over30Days: 2,
      medianHours: 100.8,
    },
    doctors: [
      { id: 'd1', name: 'Dra. Ana Ferreira', total: 20, completed: 14, noShow: 2, cancelled: 3 },
      { id: 'd2', name: 'Dr. Bruno Lima', total: 11, completed: 8, noShow: 0, cancelled: 1 },
    ],
    units: [
      {
        id: 'u1',
        name: 'Unidade Centro',
        total: 34,
        appointments: 25,
        exams: 9,
        completed: 20,
        noShow: 2,
        cancelled: 5,
      },
    ],
    specialties: [{ id: 's1', name: 'Cardiologia', total: 25, completed: 20, noShow: 2, cancelled: 3 }],
    signups: {
      total: 18,
      series: [
        { start: '2026-11-14', total: 7 },
        { start: '2026-11-15', total: 11 },
      ],
    },
    reschedules: { bookings: 6, total: 9 },
    occupancy: { offered: 120, booked: 90, occupancy: 0.75 },
    satisfaction: {
      average: 4.5,
      ratings: 6,
      series: [
        { start: '2026-11-14', average: 4, ratings: 2 },
        { start: '2026-11-15', average: 4.8, ratings: 4 },
      ],
    },
    ...overrides,
  };
}

const operationRow = (
  id: string,
  name: string,
  overrides: Partial<AdminOperations['doctors'][number]> = {},
) => ({
  id,
  name,
  offered: 40,
  booked: 30,
  occupancy: 0.75,
  completed: 24,
  noShow: 2,
  noShowRate: 0.077,
  awaitingRecord: 3,
  lateCancellations: 1,
  average: 4.5,
  ratings: 4,
  distribution: [0, 0, 1, 0, 3],
  topTags: [
    { tag: 'punctuality' as const, total: 3 },
    { tag: 'clarity' as const, total: 1 },
  ],
  ...overrides,
});

export function adminOperations(overrides: Partial<AdminOperations> = {}): AdminOperations {
  return {
    period: { from: '2026-10-17', to: '2026-11-15', granularity: 'day' },
    doctors: [
      operationRow('d1', 'Dra. Ana Ferreira'),
      operationRow('d2', 'Dr. Bruno Lima', {
        occupancy: 0.5,
        average: null,
        ratings: 0,
        distribution: [0, 0, 0, 0, 0],
        topTags: [],
      }),
    ],
    units: [operationRow('u1', 'Unidade Centro')],
    leadTime: [
      { kind: 'appointment', bookings: 30, averageHours: 30 },
      { kind: 'exam', bookings: 0, averageHours: null },
    ],
    satisfaction: { average: 4.5, ratings: 4, distribution: [0, 0, 1, 0, 3], topTags: [] },
    comments: [
      {
        kind: 'appointment',
        doctor: 'Dra. Ana Ferreira',
        unit: 'Unidade Centro',
        visitedIn: '2026-11',
        score: 5,
        comment: 'Atendimento excelente.',
      },
    ],
    ...overrides,
  };
}
