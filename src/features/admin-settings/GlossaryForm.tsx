import { useFieldArray, useFormState, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuPlus, LuX } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { Button, FieldError, IconButton, Input } from '@components/ui';
import type { FieldAliases } from '@lib/form-errors';
import { queryKeys } from '@lib/query-keys';
import { glossaryMessages } from './catalog-messages';
import {
  builtInKeyOf,
  GLOSSARY_LANG,
  GLOSSARY_LANGUAGES,
  MAX_GLOSSARY_TERM,
  MAX_GLOSSARY_TERMS,
  shownTerms,
  type GlossaryLanguage,
} from './glossary-entry';
import { glossaryApi, type GlossaryEntry, type GlossaryTerms } from './settings-api';
import { glossarySchema, type GlossaryValues } from './settings-schemas';
import { useCatalogForm } from './useCatalogForm';

const EMPTY_TERMS: GlossaryTerms = { pt: [''], en: [''], es: [''] };

const rowsOf = (terms: readonly string[]) => terms.map((value) => ({ value }));

const textsOf = (rows: readonly { value: string }[]) => rows.map(({ value }) => value);

const toValues = ({ pt, en, es }: GlossaryTerms): GlossaryValues => ({
  terms: { pt: rowsOf(pt), en: rowsOf(en), es: rowsOf(es) },
});

const toTerms = ({ terms: { pt, en, es } }: GlossaryValues): GlossaryTerms => ({
  pt: textsOf(pt),
  en: textsOf(en),
  es: textsOf(es),
});

const TERM_ALIASES: FieldAliases<GlossaryValues> = Object.fromEntries(
  GLOSSARY_LANGUAGES.flatMap((language) => [
    [`terms.${language}`, `terms.${language}`] as const,
    ...Array.from(
      { length: MAX_GLOSSARY_TERMS },
      (_, index) => [`terms.${language}.${index}`, `terms.${language}.${index}.value`] as const,
    ),
  ]),
);

const reactivates = (entry: GlossaryEntry | null) =>
  entry !== null && !entry.active && entry.origin === 'override';

function saveEntry(entry: GlossaryEntry | null, terms: GlossaryTerms) {
  if (entry === null || entry.id === null)
    return glossaryApi.create({ ...(entry && builtInKeyOf(entry)), active: true, terms });
  return glossaryApi.update(entry.id, { terms, ...(reactivates(entry) && { active: true }) });
}

function successKey(entry: GlossaryEntry | null) {
  if (entry === null) return 'glossary.created' as const;
  return entry.id === null ? ('glossary.overridden' as const) : ('glossary.saved' as const);
}

interface TermListProps {
  form: UseFormReturn<GlossaryValues>;
  language: GlossaryLanguage;
}

function TermList({ form, language }: TermListProps) {
  const { t } = useTranslation('adminSettings');
  const { control, register, setFocus } = form;
  const { fields, append, remove } = useFieldArray({ control, name: `terms.${language}` });
  const { errors } = useFormState({ control, name: `terms.${language}` });
  const languageErrors = errors.terms?.[language];
  const groupError = languageErrors?.root?.message ?? languageErrors?.message;
  const languageName = t(`glossary.languages.${language}`);
  const full = fields.length >= MAX_GLOSSARY_TERMS;
  const labelOf = (index: number) =>
    index === 0 ? t('glossary.form.canonical') : t('glossary.form.variant', { number: index });

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-text mb-1 text-[0.9375rem] font-semibold">{languageName}</legend>
      {fields.map((field, index) => (
        <div key={field.id} className="flex items-start gap-2">
          <Input
            label={labelOf(index)}
            placeholder={t('glossary.form.termPlaceholder', { language: languageName })}
            labelHidden={index > 0}
            aria-label={t('glossary.form.field', { label: labelOf(index), language: languageName })}
            hint={index === 0 ? t('glossary.form.canonicalHint') : undefined}
            lang={GLOSSARY_LANG[language]}
            autoComplete="off"
            maxLength={MAX_GLOSSARY_TERM}
            error={languageErrors?.[index]?.value?.message}
            className="flex-1"
            {...register(`terms.${language}.${index}.value`)}
          />
          {index > 0 && (
            <IconButton
              label={t('glossary.form.remove', { label: labelOf(index), language: languageName })}
              icon={<LuX />}
              onClick={() => {
                remove(index);
                setFocus(`terms.${language}.${index - 1}.value`);
              }}
            />
          )}
        </div>
      ))}
      <FieldError>{groupError}</FieldError>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          variant="ghost"
          size="sm"
          icon={<LuPlus />}
          aria-label={t('glossary.form.addFor', { language: languageName })}
          disabled={full}
          onClick={() => append({ value: '' }, { shouldFocus: true })}
        >
          {t('glossary.form.add')}
        </Button>
        <p className="text-text-muted text-[0.78125rem] tabular-nums">
          {t('glossary.form.count', { count: fields.length, max: MAX_GLOSSARY_TERMS })}
        </p>
      </div>
    </fieldset>
  );
}

export interface GlossaryFormProps {
  entry: GlossaryEntry | null;
  onDone: () => void;
}

export function GlossaryForm({ entry, onDone }: GlossaryFormProps) {
  const { t } = useTranslation(['adminSettings', 'common']);
  const form = useCatalogForm({
    schema: glossarySchema,
    defaultValues: toValues((entry && shownTerms(entry)) ?? EMPTY_TERMS),
    fields: [],
    aliases: TERM_ALIASES,
    editing: entry !== null,
    pendingChanges: reactivates(entry),
    save: (values) => saveEntry(entry, toTerms(values)),
    invalidate: [queryKeys.catalog.glossary],
    success: t(successKey(entry)),
    messages: glossaryMessages,
    onDone,
  });
  const note =
    entry?.origin === 'built_in'
      ? t('glossary.form.overrideNote')
      : reactivates(entry)
        ? t('glossary.form.reactivateNote')
        : t('glossary.form.note');

  return (
    <FormShell
      onSubmit={form.onSubmit}
      alert={form.alert}
      submitting={form.formState.isSubmitting}
      onCancel={onDone}
      submitLabel={entry ? t('common:actions.save') : t('glossary.form.create')}
      submitDisabled={form.unchanged}
    >
      <p className="text-text-secondary text-sm">{note}</p>
      {GLOSSARY_LANGUAGES.map((language) => (
        <TermList key={language} form={form} language={language} />
      ))}
    </FormShell>
  );
}
