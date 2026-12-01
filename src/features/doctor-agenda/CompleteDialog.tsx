import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { isStale } from '@components/bookings/stale-appointment';
import { Button, Dialog, FormAlert, Input, Reveal, Swap } from '@components/ui';
import { useActiveExamTypes } from '@hooks/useActiveCatalog';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { ApiError } from '@lib/api/api-error';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import { MOTION_EASE, MOTION_MS, motionAllowed } from '@lib/motion';
import { queryKeys } from '@lib/query-keys';
import type { CompletionInput } from './doctor-api';
import {
  completeSchema,
  emptyRecord,
  noteFields,
  RECORD_ALIASES,
  STEPS,
  type CompleteOutput,
  type CompleteValues,
  type FollowUpChoice,
} from './record-schema';
import { DiagnosesControl } from './DiagnosesField';
import { PatientContextAside, PatientContextToggle } from './PatientContextPanel';
import { ExamsStep, FollowUpStep, NoteFields, StepProgress } from './RecordSteps';

const METRIC_FIELDS = ['metrics.systolic', 'metrics.diastolic', 'metrics.weightKg'] as const;

const FIELDS = [
  ...METRIC_FIELDS,
  ...noteFields,
  'record.followUp.customDays',
  'record.followUp.note',
] as const;

type FieldName = (typeof FIELDS)[number];

const EXAMS_FIELD = 'record.examRequests';

const STEP_PREFIXES = ['metrics', 'record.note', EXAMS_FIELD, 'record.followUp'] as const;

const stepOf = (path: string) =>
  Math.max(
    0,
    STEP_PREFIXES.findIndex((prefix) => path.startsWith(prefix)),
  );

const isField = (path: string): path is FieldName => (FIELDS as readonly string[]).includes(path);

function errorPaths(errors: object, prefix = ''): string[] {
  return Object.entries(errors).flatMap(([key, value]: [string, unknown]) => {
    if (!value || typeof value !== 'object') return [];
    const path = prefix ? `${prefix}.${key}` : key;
    return 'message' in value && typeof value.message === 'string' ? [path] : errorPaths(value, path);
  });
}

const firstOf = (paths: readonly string[]) =>
  [...paths].sort(
    (a, b) =>
      stepOf(a) - stepOf(b) ||
      (FIELDS as readonly string[]).indexOf(a) - (FIELDS as readonly string[]).indexOf(b),
  )[0];

function useHeightMorph(box: RefObject<HTMLElement | null>, key: unknown) {
  const from = useRef<number | null>(null);
  const running = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const node = box.current;
    const start = from.current;
    from.current = null;
    if (!node || start === null || typeof node.animate !== 'function' || !motionAllowed()) return;
    running.current?.cancel();
    const end = node.offsetHeight;
    if (Math.abs(end - start) < 1) return;
    running.current = node.animate(
      [
        { height: `${start}px`, overflow: 'hidden' },
        { height: `${end}px`, overflow: 'hidden' },
      ],
      { duration: MOTION_MS.base, easing: MOTION_EASE.out },
    );
  }, [box, key]);
  return () => {
    from.current = box.current?.offsetHeight ?? null;
  };
}

interface CompleteFormProps {
  loading: boolean;
  onSubmit: (completion: CompletionInput) => Promise<void>;
  onClose: () => void;
}

interface ContextState {
  patientId: string;
  contextOpen: boolean;
  onToggleContext: () => void;
}

function CompleteForm({
  loading,
  onSubmit,
  onClose,
  firstFieldRef,
  patientId,
  contextOpen,
  onToggleContext,
}: CompleteFormProps & ContextState & { firstFieldRef: RefObject<HTMLInputElement | null> }) {
  const { t } = useTranslation('doctorAgenda');
  const { t: tRecord } = useTranslation('visitRecord');
  const queryClient = useQueryClient();
  useActiveExamTypes();
  const schema = useMemo(() => completeSchema(t, tRecord), [t, tRecord]);
  const [step, setStep] = useState(0);
  const [focusRequest, setFocusRequest] = useState<{ path: string | null } | null>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    getErrors,
    trigger,
    formState: { errors },
  } = useForm<CompleteValues, unknown, CompleteOutput>({
    resolver: zodResolver(schema),
    shouldFocusError: false,
    defaultValues: { metrics: { systolic: '', diastolic: '', weightKg: '' }, record: emptyRecord },
  });
  const rememberHeight = useHeightMorph(stepRef, step);
  const goTo = (target: number, focusPath: string | null = null) => {
    if (target === step && !focusPath) return;
    if (target !== step) rememberHeight();
    setStep(target);
    setFocusRequest({ path: focusPath });
  };
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    FIELDS,
    (error) => {
      if (isStale(error)) {
        onClose();
        return true;
      }
      if (error instanceof ApiError) {
        const named = Object.keys(error.fields).map(
          (name) => RECORD_ALIASES[name as keyof typeof RECORD_ALIASES] ?? name,
        );
        const first = firstOf(named.filter(isField));
        if (first) goTo(stepOf(first), first);
        else if (error.fields[EXAMS_FIELD]) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.catalog.activeExamTypes });
          goTo(stepOf(EXAMS_FIELD));
        }
      }
      return false;
    },
    undefined,
    RECORD_ALIASES,
  );

  useEffect(() => {
    if (!focusRequest) return;
    const { path } = focusRequest;
    const frame = requestAnimationFrame(() => {
      if (path && isField(path)) setFocus(path);
      else stepRef.current?.querySelector<HTMLElement>('input:not([disabled]), textarea')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [focusRequest, setFocus]);

  const submit = handleSubmit(
    ({ metrics, record }) => run(() => onSubmit({ metrics, record })),
    (invalid) => {
      const first = firstOf(errorPaths(invalid));
      if (first) goTo(stepOf(first), first);
    },
  );
  const last = step === STEPS.length - 1;
  const pressure = { inputMode: 'numeric', autoComplete: 'off' } as const;
  const systolic = register('metrics.systolic');
  const name = STEPS[step] ?? 'metrics';
  const asideId = useId();

  return (
    <div className="flex items-start">
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="flex min-w-0 flex-1 flex-col gap-5"
      >
        <div className="-mt-2 -mb-1 flex justify-end">
          <PatientContextToggle
            asideId={asideId}
            open={contextOpen}
            onToggle={onToggleContext}
            patientId={patientId}
          />
        </div>
        <StepProgress step={step} onStep={(target) => goTo(target)} />
        <fieldset disabled={loading} className="flex min-w-0 flex-col">
          <legend className="sr-only">{tRecord(`steps.${name}`)}</legend>
          <div ref={stepRef} className="min-w-0">
            <Swap state={name}>
              {name === 'metrics' ? (
                <div className="flex flex-col gap-4">
                  <fieldset className="flex min-w-0 flex-col gap-3">
                    <legend className="text-text mb-3 text-[0.9375rem] font-semibold">
                      {t('complete.pressure')}
                    </legend>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label={t('complete.systolic')}
                        placeholder="120"
                        error={errors.metrics?.systolic?.message}
                        {...pressure}
                        {...systolic}
                        ref={(element) => {
                          systolic.ref(element);
                          firstFieldRef.current = element;
                        }}
                      />
                      <Input
                        label={t('complete.diastolic')}
                        placeholder="80"
                        error={errors.metrics?.diastolic?.message}
                        {...pressure}
                        {...register('metrics.diastolic')}
                      />
                    </div>
                  </fieldset>
                  <Input
                    label={t('complete.weight')}
                    placeholder={t('complete.weightPlaceholder')}
                    hint={t('complete.weightHint')}
                    inputMode="decimal"
                    autoComplete="off"
                    error={errors.metrics?.weightKg?.message}
                    {...register('metrics.weightKg')}
                  />
                </div>
              ) : name === 'note' ? (
                <NoteFields
                  field={(key) => register(`record.note.${key}`)}
                  error={(key) => errors.record?.note?.[key]?.message}
                  diagnoses={<DiagnosesControl control={control} name="record.note.diagnoses" />}
                />
              ) : name === 'exams' ? (
                <ExamsStep control={control} register={register} errors={errors} />
              ) : (
                <FollowUpStep
                  control={control}
                  register={register}
                  errors={errors}
                  onChoice={(choice: FollowUpChoice) => setValue('record.followUp.choice', choice)}
                />
              )}
            </Swap>
          </div>
        </fieldset>
        <Reveal value={alert} className="[--reveal-gap:--spacing(4)]">
          {(message) => <FormAlert>{message}</FormAlert>}
        </Reveal>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:justify-end">
          <Button
            variant="secondary"
            disabled={loading}
            className="sm:mr-auto"
            onClick={() => (step === 0 ? onClose() : goTo(step - 1))}
          >
            {step === 0 ? t('complete.back') : tRecord('nav.previous')}
          </Button>
          {!last && (
            <Button variant="secondary" disabled={loading} onClick={() => goTo(step + 1)}>
              {tRecord('nav.next')}
            </Button>
          )}
          <Button
            type="submit"
            loading={loading}
            loadingLabel={t('complete.submitting')}
            className={cx(!last && 'col-span-2')}
          >
            {t('complete.title')}
          </Button>
        </div>
      </form>
      <PatientContextAside id={asideId} open={contextOpen} patientId={patientId} />
    </div>
  );
}

export interface CompleteDialogProps extends CompleteFormProps {
  appointment: DoctorAppointment | null;
  fallbackFocus: RefObject<HTMLElement | null>;
}

export function CompleteDialog({
  appointment,
  loading,
  onSubmit,
  onClose,
  fallbackFocus,
}: CompleteDialogProps) {
  const { t } = useTranslation('doctorAgenda');
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const [contextOpen, setContextOpen] = useState(true);
  return (
    <Dialog
      placement="drawer"
      open={appointment !== null}
      onClose={onClose}
      title={t('complete.title')}
      description={
        appointment &&
        t('complete.description', {
          patient: appointment.patient.fullName,
          date: formatDateTime(appointment.startsAt),
        })
      }
      wide={desktop && contextOpen ? 'split' : true}
      dismissible={!loading}
      initialFocus={firstFieldRef}
      fallbackFocus={fallbackFocus}
    >
      {appointment && (
        <CompleteForm
          key={appointment.id}
          loading={loading}
          onSubmit={onSubmit}
          onClose={onClose}
          firstFieldRef={firstFieldRef}
          patientId={appointment.patient.id}
          contextOpen={contextOpen}
          onToggleContext={() => setContextOpen((open) => !open)}
        />
      )}
    </Dialog>
  );
}
