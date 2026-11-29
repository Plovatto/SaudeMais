export const NOTE_KEYS = ['chiefComplaint', 'findings', 'plan', 'patientInstructions'] as const;

export type NoteKey = (typeof NOTE_KEYS)[number];
