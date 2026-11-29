import { areas, BOOK_APPOINTMENT_PATH, BOOK_EXAM_PATH } from './areas';

export const CARE_PARAMS = {
  examRequest: 'pedido',
  examType: 'exame',
  followUp: 'retorno',
  doctor: 'medico',
  specialty: 'especialidade',
} as const;

const withParams = (path: string, params: Record<string, string>) =>
  `${areas.patient.base}/${path}?${new URLSearchParams(params).toString()}`;

export const examRequestUrl = (requestId: string, examTypeId: string) =>
  withParams(BOOK_EXAM_PATH, { [CARE_PARAMS.examRequest]: requestId, [CARE_PARAMS.examType]: examTypeId });

export const followUpUrl = (followUpId: string, doctorId: string, specialtyId: string) =>
  withParams(BOOK_APPOINTMENT_PATH, {
    [CARE_PARAMS.followUp]: followUpId,
    [CARE_PARAMS.doctor]: doctorId,
    [CARE_PARAMS.specialty]: specialtyId,
  });
