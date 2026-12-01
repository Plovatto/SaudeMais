import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormRegisterReturn,
} from 'react-hook-form';
import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatedList, CheckChips, Input, Reveal, RadioChips, Textarea } from '@components/ui';
import { overline } from '@components/ui/styles';
import type { NoteKey } from '@constants/visit-record';
import { useActiveExamTypes } from '@hooks/useActiveCatalog';
import { addDays, formatDate, todayInSaoPaulo } from '@lib/date';
import { cx } from '@lib/cx';
import {
  CUSTOM_DAYS,
  FOLLOW_UP_DAYS,
  FOLLOW_UP_PRESETS,
  MAX_EXAM_REQUESTS,
  NOTE_LIMITS,
  PRIVATE_NOTE_KEYS,
  STEPS,
  type CompleteOutput,
  type CompleteValues,
  type FollowUpChoice,
} from './record-schema';

interface StepFields {
  control: Control<CompleteValues, unknown, CompleteOutput>;
  register: UseFormRegister<CompleteValues>;
  errors: FieldErrors<CompleteValues>;
}

export function StepProgress({ step, onStep }: { step: number; onStep: (step: number) => void }) {
  const { t } = useTranslation('visitRecord');
  const current = STEPS[step] ?? 'metrics';
  return (
    <nav aria-label={t('steps.label')} className="flex flex-col gap-2.5">
      <ol className="grid grid-cols-4 gap-1.5">
        {STEPS.map((name, index) => (
          <li key={name} className="min-w-0">
            <button
              type="button"
              aria-current={index === step ? 'step' : undefined}
              onClick={() => onStep(index)}
              className={cx(
                'focus-visible:outline-focus flex w-full min-w-0 flex-col gap-1.5 rounded-md pt-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2',
                index === step ? 'text-text' : 'text-text-muted can-hover:hover:text-text-secondary',
              )}
            >
              <span
                aria-hidden
                className={cx(
                  'h-1 w-full origin-left rounded-full transition-colors duration-(--duration-base) ease-out',
                  index <= step ? 'bg-role-strong' : 'bg-surface-strong',
                )}
              />
              <span className="truncate text-xs font-semibold">
                {t(`steps.${name}`)}
                {index < step && (
                  <>
                    {' '}
                    <span className="sr-only">{t('steps.done')}</span>
                  </>
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="sr-only">
        {t('steps.progress', { current: step + 1, total: STEPS.length, name: t(`steps.${current}`) })}
      </p>
    </nav>
  );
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
      hint={key === 'patientInstructions' ? t('note.instructionsHint') : undefined}
      error={error(key)}
      {...field(key)}
    />
  );
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex min-w-0 flex-col gap-4">
        <legend className="text-text-secondary mb-4 text-[0.8125rem]">{t('note.privateHint')}</legend>
        {PRIVATE_NOTE_KEYS.map((key) => (
          <Fragment key={key}>
            {textarea(key)}
            {key === 'assessment' && diagnoses}
          </Fragment>
        ))}
      </fieldset>
      {textarea('patientInstructions')}
    </div>
  );
}

export function ExamsStep({ control, register, errors }: StepFields) {
  const { t } = useTranslation('visitRecord');
  const examTypes = useActiveExamTypes();
  const { fields, append, remove } = useFieldArray({ control, name: 'record.examRequests', keyName: 'key' });
  const selected = fields.map((field) => field.examTypeId);
  const nameOf = (id: string) => examTypes.data?.find((item) => item.id === id)?.name ?? '';
  const choose = (next: string[]) => {
    next
      .filter((id) => !selected.includes(id))
      .slice(0, MAX_EXAM_REQUESTS - selected.length)
      .forEach((examTypeId) => append({ examTypeId, note: '' }));
    const removed = selected.flatMap((id, index) => (next.includes(id) ? [] : [index]));
    if (removed.length > 0) remove(removed);
  };
  return (
    <div className="flex flex-col gap-4">
      {examTypes.data ? (
        <CheckChips
          legend={t('exams.legend')}
          options={examTypes.data.map((item) => ({ value: item.id, label: item.name }))}
          values={selected}
          onValuesChange={choose}
        />
      ) : (
        <p className="text-text-secondary text-sm">{t('exams.loading')}</p>
      )}
      <p aria-live="polite" className={cx(overline)}>
        {t('exams.selected', { count: fields.length })}
        {fields.length >= MAX_EXAM_REQUESTS && ` ${t('exams.limit', { max: MAX_EXAM_REQUESTS })}`}
      </p>
      <AnimatedList
        items={fields}
        getKey={(field) => field.examTypeId}
        appear={false}
        className="flex flex-col gap-3"
        renderItem={(field) => {
          const index = fields.findIndex((item) => item.examTypeId === field.examTypeId);
          const exam = nameOf(field.examTypeId);
          return index < 0 ? (
            <Input label={t('exams.noteLabel', { exam })} placeholder={t('exams.notePlaceholder')} disabled />
          ) : (
            <Input
              label={t('exams.noteLabel', { exam })}
              placeholder={t('exams.notePlaceholder')}
              autoComplete="off"
              error={errors.record?.examRequests?.[index]?.note?.message}
              {...register(`record.examRequests.${index}.note`)}
            />
          );
        }}
      />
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
    <div className="flex flex-col gap-4">
      <RadioChips
        legend={t('followUp.legend')}
        options={options}
        value={choice as FollowUpChoice}
        onValueChange={onChoice}
      />
      <Reveal value={choice === CUSTOM_DAYS} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <Input
            label={t('followUp.customLabel')}
            placeholder={t('followUp.customPlaceholder')}
            hint={daysError ? undefined : dueText || t('followUp.customHint')}
            inputMode="numeric"
            autoComplete="off"
            error={daysError}
            {...register('record.followUp.customDays')}
          />
        )}
      </Reveal>
      <Reveal value={choice ? true : null} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <div className="flex flex-col gap-4">
            {choice !== CUSTOM_DAYS && dueText && (
              <p className="text-text-secondary text-sm tabular-nums">{dueText}</p>
            )}
            <Input
              label={t('followUp.note')}
              placeholder={t('followUp.notePlaceholder')}
              autoComplete="off"
              error={errors.record?.followUp?.note?.message}
              {...register('record.followUp.note')}
            />
          </div>
        )}
      </Reveal>
    </div>
  );
}
