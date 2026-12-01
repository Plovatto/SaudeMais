import type { TFunction } from 'i18next';
import { NOTE_KEYS } from '@constants/visit-record';
import { visitTypeLabels } from '@constants/visit-types';
import type { Encounter, EncounterOf } from './chart-api';

type Appointment = EncounterOf<'appointment'>;

export const noteTexts = (note: Appointment['note']) =>
  NOTE_KEYS.flatMap((key) => {
    const text = note?.[key];
    return text ? [{ key, text }] : [];
  });

export const encounterTitle = (encounter: Encounter) =>
  encounter.kind === 'appointment'
    ? `${encounter.specialty.name} · ${visitTypeLabels[encounter.visitType]}`
    : encounter.examType.name;

export const encounterMeta = (encounter: Encounter, t: TFunction<'encounters'>) =>
  encounter.kind === 'exam'
    ? encounter.unit.name
    : encounter.own
      ? t('card.withYou')
      : encounter.doctor.fullName;

export const hasRecords = (encounter: Appointment) =>
  noteTexts(encounter.note).length > 0 ||
  encounter.examRequests.length > 0 ||
  encounter.followUp !== null ||
  encounter.documents.length > 0 ||
  encounter.metrics !== null;
