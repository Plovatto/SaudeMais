import { i18n } from '@lib/i18n';
import type { MessageOverrides } from '@lib/messages/errors';
import type { IssueDocumentBody } from './documents-api';

export interface IssueFormProps {
  submitting: boolean;
  onSubmit: (body: IssueDocumentBody) => Promise<void>;
  onCancel: () => void;
}

const DOCUMENT_CODES = [
  'INVALID_STATE',
  'DOCUMENT_LIMIT',
  'ALREADY_REVOKED',
  'NOT_FOUND',
  'SIGNATURE_PENDING',
] as const;

export const documentMessages = (): MessageOverrides =>
  Object.fromEntries(DOCUMENT_CODES.map((code) => [code, i18n.t(`documents:codes.${code}`)]));
