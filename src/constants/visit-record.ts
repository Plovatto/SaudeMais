export const NOTE_KEYS = ['chiefComplaint', 'findings', 'assessment', 'plan', 'patientInstructions'] as const;

export type NoteKey = (typeof NOTE_KEYS)[number];
