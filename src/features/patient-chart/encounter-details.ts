import { NOTE_KEYS } from '@constants/visit-record';
import type { EncounterOf } from './chart-api';

type Appointment = EncounterOf<'appointment'>;

export const noteTexts = (note: Appointment['note']) =>
  NOTE_KEYS.flatMap((key) => {
    const text = note?.[key];
    return text ? [{ key, text }] : [];
  });

export const hasDetails = (encounter: Appointment) =>
  encounter.restricted ||
  Boolean(encounter.cancellation?.reason) ||
  noteTexts(encounter.note).length > 0 ||
  encounter.examRequests.length > 0 ||
  encounter.followUp !== null ||
  encounter.documents.length > 0 ||
  encounter.metrics !== null;
