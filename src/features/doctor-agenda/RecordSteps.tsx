import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormRegisterReturn,
} from 'react-hook-form';
import { Fragment, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarCheck } from 'react-icons/lu';
import { StepSection, stepStack } from '@components/forms/StepSection';
import {
  AnimatedList,
  CheckChips,
  CloseButton,
  Input,
  Reveal,
  RadioChips,
  SearchInput,
  Textarea,
} from '@components/ui';
import { overline } from '@components/ui/styles';
import type { NoteKey } from '@constants/visit-record';
import { useActiveExamTypes } from '@hooks/useActiveCatalog';
import { addDays, formatDate, todayInSaoPaulo } from '@lib/date';
import { cx } from '@lib/cx';
import { foldText } from '@lib/fold';
import {
  CUSTOM_DAYS,
  FOLLOW_UP_DAYS,
  FOLLOW_UP_PRESETS,
  MAX_EXAM_REQUESTS,
  NOTE_LIMITS,
  PRIVATE_NOTE_KEYS,
  type CompleteOutput,
  type CompleteValues,
  type FollowUpChoice,
} from './record-schema';

interface StepFields {
  control: Control<CompleteValues, unknown, CompleteOutput>;
  register: UseFormRegister<CompleteValues>;
  errors: FieldErrors<CompleteValues>;
}

export interface NoteFieldsProps {
  field: (key: NoteKey) => UseFormRegisterReturn;
  error: (key: NoteKey) => string | undefined;
  diagnoses: ReactNode;
}

export function NoteFields({ field, error, diagnoses }: NoteFieldsProps) {
  const { t } = useTranslation('visitRecord');
  const textarea = (key: NoteKey) => (
    <Textarea
      key={key}
      label={t(`note.${key}`)}
      placeholder={t(`notePlaceholder.${key}`)}
      rows={key === 'patientInstructions' ? 3 : 2}
      maxLength={NOTE_LIMITS[key]}
      error={error(key)}
      {...field(key)}
    />
  );
  return (
    <div className={stepStack}>
      <StepSection title={t('note.privateTitle')} hint={t('note.privateHint')}>
        {PRIVATE_NOTE_KEYS.map((key) => (
          <Fragment key={key}>
            {textarea(key)}
            {key === 'assessment' && diagnoses}
          </Fragment>
        ))}
      </StepSection>
      <StepSection title={t('note.patientTitle')} hint={t('note.instructionsHint')}>
        {textarea('patientInstructions')}
      </StepSection>
    </div>
  );
}

export function ExamsStep({ control, register, errors }: StepFields) {
  const { t } = useTranslation('visitRecord');
  const examTypes = useActiveExamTypes();
  const [search, setSearch] = useState('');
  const { fields, append, remove } = useFieldArray({ control, name: 'record.examRequests', keyName: 'key' });
  const selected = fields.map((field) => field.examTypeId);
  const nameOf = (id: string) => examTypes.data?.find((item) => item.id === id)?.name ?? '';
  const query = foldText(search);
  const options = (examTypes.data ?? [])
    .filter((item) => foldText(item.name).includes(query))
    .map((item) => ({ value: item.id, label: item.name }));
  const choose = (visible: string[]) => {
    const shown = options.map((option) => option.value);
    const next = [...selected.filter((id) => !shown.includes(id)), ...visible];
    next
      .filter((id) => !selected.includes(id))
      .slice(0, MAX_EXAM_REQUESTS - selected.length)
      .forEach((examTypeId) => append({ examTypeId, note: '' }));
    const removed = selected.flatMap((id, index) => (next.includes(id) ? [] : [index]));
    if (removed.length > 0) remove(removed);
  };
  const limitText =
    fields.length >= MAX_EXAM_REQUESTS ? t('exams.limit', { max: MAX_EXAM_REQUESTS }) : undefined;
  return (
    <div className={stepStack}>
      <StepSection title={t('exams.requested')} hint={limitText}>
        <p aria-live="polite" className={cx(overline, fields.length > 0 && 'sr-only')}>
          {t('exams.selected', { count: fields.length })}
        </p>
        <AnimatedList
          items={fields}
          getKey={(field) => field.examTypeId}
          appear={false}
          className="flex flex-col gap-2.5 empty:hidden"
          renderItem={(field) => {
            const index = fields.findIndex((item) => item.examTypeId === field.examTypeId);
            const exam = nameOf(field.examTypeId);
            return (
              <div className="border-border bg-surface-muted/60 rounded-tile flex flex-col gap-2 border p-3">
                <div className="flex items-center gap-2">
                  <span className="text-text min-w-0 flex-1 text-sm font-semibold break-words">{exam}</span>
                  <CloseButton
                    label={t('exams.remove', { exam })}
                    disabled={index < 0}
                    onClick={() => remove(index)}
                    className="-my-1.5 -me-1.5"
                  />
                </div>
                {index < 0 ? (
                  <Input
                    label={t('exams.noteLabel', { exam })}
                    placeholder={t('exams.notePlaceholder')}
                    disabled
                  />
                ) : (
                  <Input
                    label={t('exams.noteLabel', { exam })}
                    placeholder={t('exams.notePlaceholder')}
                    autoComplete="off"
                    error={errors.record?.examRequests?.[index]?.note?.message}
                    {...register(`record.examRequests.${index}.note`)}
                  />
                )}
              </div>
            );
          }}
        />
      </StepSection>
      <StepSection title={t('exams.legend')}>
        {examTypes.data ? (
          <>
            <SearchInput
              label={t('exams.search')}
              placeholder={t('exams.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="border-border rounded-tile max-h-44 [scrollbar-width:thin] overflow-y-auto overscroll-contain border p-2.5 [&_label]:grow [&_label]:justify-center">
              {options.length > 0 ? (
                <CheckChips
                  legend={t('exams.legend')}
                  hideLegend
                  options={options}
                  values={selected}
                  onValuesChange={choose}
                />
              ) : (
                <p className="text-text-muted py-4 text-center text-sm">{t('exams.noMatch')}</p>
              )}
            </div>
          </>
        ) : (
          <p className="text-text-secondary text-sm">{t('exams.loading')}</p>
        )}
      </StepSection>
    </div>
  );
}

const dueDate = (choice: FollowUpChoice, customDays: string) => {
  const days = Number(choice === CUSTOM_DAYS ? customDays : choice);
  if (!choice || !Number.isInteger(days) || days < FOLLOW_UP_DAYS.min || days > FOLLOW_UP_DAYS.max)
    return null;
  return formatDate(addDays(todayInSaoPaulo(), days));
};

export function FollowUpStep({
  control,
  register,
  errors,
  onChoice,
}: StepFields & { onChoice: (choice: FollowUpChoice) => void }) {
  const { t } = useTranslation('visitRecord');
  const [choice, customDays] = useWatch({
    control,
    name: ['record.followUp.choice', 'record.followUp.customDays'],
  });
  const options = [
    { value: '' as FollowUpChoice, label: t('followUp.none') },
    ...FOLLOW_UP_PRESETS.map((days) => ({ value: days, label: t('followUp.days', { count: Number(days) }) })),
    { value: CUSTOM_DAYS as FollowUpChoice, label: t('followUp.custom') },
  ];
  const due = dueDate(choice as FollowUpChoice, customDays);
  const dueText = due && t('followUp.due', { date: due });
  const daysError = errors.record?.followUp?.customDays?.message;
  return (
    <StepSection title={t('followUp.title')} hint={t('followUp.hint')}>
      <RadioChips
        legend={t('followUp.legend')}
        hideLegend
        options={options}
        value={choice as FollowUpChoice}
        onValueChange={onChoice}
      />
      <Reveal value={choice === CUSTOM_DAYS} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <Input
            label={t('followUp.customLabel')}
            placeholder={t('followUp.customPlaceholder')}
            hint={daysError ? undefined : t('followUp.customHint')}
            inputMode="numeric"
            autoComplete="off"
            error={daysError}
            {...register('record.followUp.customDays')}
          />
        )}
      </Reveal>
      <Reveal value={dueText || null} className="[--reveal-gap:--spacing(4)]">
        {(text) => (
          <p className="bg-role-soft text-role-text rounded-tile flex items-center gap-2.5 px-3.5 py-3 text-sm font-semibold tabular-nums">
            <LuCalendarCheck aria-hidden className="size-[18px] shrink-0" />
            {text}
          </p>
        )}
      </Reveal>
      <Reveal value={choice ? true : null} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <Input
            label={t('followUp.note')}
            placeholder={t('followUp.notePlaceholder')}
            autoComplete="off"
            error={errors.record?.followUp?.note?.message}
            {...register('record.followUp.note')}
          />
        )}
      </Reveal>
    </StepSection>
  );
}
