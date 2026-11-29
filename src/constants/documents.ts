export const DOCUMENT_KINDS = ['prescription', 'certificate', 'attendance_declaration'] as const;

export type DocumentKindName = (typeof DOCUMENT_KINDS)[number];

export const isDocumentKind = (kind: string | null): kind is DocumentKindName =>
  DOCUMENT_KINDS.some((known) => known === kind);
