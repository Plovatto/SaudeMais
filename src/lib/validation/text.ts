import { z } from 'zod';
import { i18n } from '@lib/i18n';

export type ValidationMessage = string | (() => string);

export const FREE_TEXT_MAX = 500;

export const TIME_PATTERN = /^\d{2}:\d{2}$/;

export const choice = (message: () => string) => z.string().min(1, { error: message });

const NO_CONTROL_ALLOWED: ReadonlySet<string> = new Set();
const LINE_BREAKS: ReadonlySet<string> = new Set(['\n', '\r', '\t']);

const codePoints = (value: string) => [...value].length;

const hasControlCharacter = (value: string, allowed: ReadonlySet<string>) =>
  [...value].some((character) => {
    const code = character.codePointAt(0) ?? 0;
    return (code < 32 || code === 127) && !allowed.has(character);
  });

interface TextRules {
  controlMessage?: ValidationMessage;
  multiline?: boolean;
}

export function boundedText(
  min: number,
  max: number,
  message: ValidationMessage,
  { controlMessage = () => i18n.t('common:validation.textControl'), multiline = false }: TextRules = {},
) {
  const allowed = multiline ? LINE_BREAKS : NO_CONTROL_ALLOWED;
  return z
    .string()
    .trim()
    .refine((value) => !hasControlCharacter(value, allowed), { error: controlMessage })
    .refine((value) => codePoints(value) >= min && codePoints(value) <= max, { error: message });
}

export const freeText = (max = FREE_TEXT_MAX) =>
  boundedText(0, max, () => i18n.t('common:validation.maxLength', { max }), { multiline: true });
