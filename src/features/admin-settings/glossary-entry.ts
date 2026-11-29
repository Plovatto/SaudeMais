import { HTML_LANG } from '@lib/i18n';
import type { GlossaryEntry, GlossaryTerms } from './settings-api';

export const GLOSSARY_LANGUAGES = ['pt', 'en', 'es'] as const;

export type GlossaryLanguage = (typeof GLOSSARY_LANGUAGES)[number];

export const MAX_GLOSSARY_TERMS = 8;
export const MAX_GLOSSARY_TERM = 80;

export const GLOSSARY_LANG: Record<GlossaryLanguage, string> = { ...HTML_LANG, es: 'es' };

export const foldTerm = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/gu, ' ').trim().toLowerCase();

export const shownTerms = ({ terms, builtIn }: GlossaryEntry): GlossaryTerms | null => terms ?? builtIn;

export const canonicalTerm = (entry: GlossaryEntry, language: GlossaryLanguage) =>
  shownTerms(entry)?.[language][0];

export const entryTitle = (entry: GlossaryEntry) => canonicalTerm(entry, 'pt') ?? entry.builtInKey ?? '';

export const builtInKeyOf = ({ builtInKey }: GlossaryEntry) => (builtInKey === null ? {} : { builtInKey });
