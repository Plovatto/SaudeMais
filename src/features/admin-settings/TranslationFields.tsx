import { useEffect, useRef, useState } from 'react';
import {
  get,
  useController,
  useFormState,
  useWatch,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuLanguages } from 'react-icons/lu';
import { Button, Input, Textarea } from '@components/ui';
import { HTML_LANG, LANGUAGE_NAMES } from '@lib/i18n';
import { errorMessage } from '@lib/messages/errors';
import { isDirty } from './dirty-values';
import { translationsApi } from './settings-api';
import type { ContentTranslations } from './useContentTranslations';

export interface TranslationFieldConfig<F extends string> {
  name: F;
  label: string;
  multiline?: boolean;
  maxLength?: number;
}

interface TranslationFieldProps<T extends FieldValues, F extends string> {
  control: Control<T>;
  translation: ContentTranslations<F>;
  config: TranslationFieldConfig<F>;
}

const textOf = (value: unknown) => (typeof value === 'string' ? value : '');

function TranslationField<T extends FieldValues, F extends string>({
  control,
  translation,
  config: { name, label, multiline = false, maxLength },
}: TranslationFieldProps<T, F>) {
  const { t } = useTranslation('adminSettings');
  const sourceName = name as string as Path<T>;
  const { field, fieldState } = useController({ control, name: `translations.${name}` as Path<T> });
  const source = textOf(useWatch({ control, name: sourceName }));
  const { dirtyFields } = useFormState({ control, name: sourceName });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const element = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const request = useRef<AbortController | null>(null);
  const { other, isOriginal } = translation;
  const from = translation.textLanguage(name, isDirty(get(dirtyFields, sourceName)));
  const blocked = source.trim() === '' && !isOriginal;
  const value = textOf(field.value);
  const latest = useRef({ source, value });
  const { onChange } = field;

  useEffect(() => {
    latest.current = { source, value };
  }, [source, value]);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (blocked && value !== '') onChange('');
  }, [blocked, value, onChange]);

  const fieldLabel = t('translations.field', { field: label, language: LANGUAGE_NAMES[other] });
  const stale = translation.isStale(name, other) && !translation.isKept(name) && !fieldState.isDirty;
  const fieldProps = {
    name: field.name,
    ref: (node: HTMLInputElement | HTMLTextAreaElement | null) => {
      element.current = node;
      field.ref(node);
    },
    value,
    onBlur: field.onBlur,
    onChange: (event: { target: { value: string } }) => {
      setNotice(null);
      field.onChange(event.target.value);
    },
    label: fieldLabel,
    placeholder: t('translations.placeholder', { language: LANGUAGE_NAMES[other] }),
    lang: HTML_LANG[other],
    maxLength,
    disabled: blocked,
    error: fieldState.error?.message,
    hint: blocked ? t('translations.needsSource') : stale ? t('translations.stale') : undefined,
  };

  const suggest = async () => {
    const asked = { source, value };
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setLoading(true);
    setNotice(null);
    try {
      const { text } = await translationsApi.suggest({ text: source, from, to: other }, controller.signal);
      const current = latest.current;
      if (controller.signal.aborted || current.source !== asked.source || current.value !== asked.value)
        return;
      if (text === null) setNotice(t('translations.unavailable'));
      else onChange(text);
    } catch (error) {
      if (!controller.signal.aborted) setNotice(errorMessage(error));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const keep = () => {
    translation.keep(name);
    element.current?.focus();
  };

  return (
    <div className="flex flex-col gap-1.5">
      {multiline ? <Textarea rows={3} {...fieldProps} /> : <Input autoComplete="off" {...fieldProps} />}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          variant="ghost"
          size="sm"
          icon={<LuLanguages />}
          aria-label={t('translations.suggestFor', { field: label })}
          loading={loading}
          disabled={source.trim() === '' || from === other}
          onClick={() => void suggest()}
        >
          {t('translations.suggest')}
        </Button>
        {stale && (
          <Button
            variant="ghost"
            size="sm"
            icon={<LuCheck />}
            aria-label={t('translations.keepFor', { field: label })}
            onClick={keep}
          >
            {t('translations.keep')}
          </Button>
        )}
        <p role="status" className="text-text-muted text-[0.78125rem]">
          {notice}
        </p>
      </div>
    </div>
  );
}

interface TranslationFieldsProps<T extends FieldValues, F extends string> {
  control: Control<T>;
  translation: ContentTranslations<F>;
  fields: readonly TranslationFieldConfig<F>[];
}

export function TranslationFields<T extends FieldValues, F extends string>({
  control,
  translation,
  fields,
}: TranslationFieldsProps<T, F>) {
  const { t } = useTranslation('adminSettings');
  const language = LANGUAGE_NAMES[translation.other];
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-text mb-1 text-[0.9375rem] font-semibold">
        {translation.isOriginal ? t('translations.original', { language }) : language}
      </legend>
      {!translation.isOriginal && (
        <p className="text-text-muted text-[0.78125rem]">{t('translations.blankHint')}</p>
      )}
      {fields.map((config) => (
        <TranslationField key={config.name} control={control} translation={translation} config={config} />
      ))}
    </fieldset>
  );
}
