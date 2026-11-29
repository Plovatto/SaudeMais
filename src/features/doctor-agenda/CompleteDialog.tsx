import { zodResolver } from '@hookform/resolvers/zod';
import type { TFunction } from 'i18next';
import { useMemo, useRef, type RefObject } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isStale } from '@components/bookings/stale-appointment';
import { Button, Dialog, FormAlert, Input, Reveal } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import type { DoctorAppointment, HealthMetricsInput } from '@lib/api/models';
import { formatDateTime } from '@lib/date';
import { optionalNumber } from '@lib/validation/number';

const LIMITS = {
  systolic: { min: 50, max: 300 },
  diastolic: { min: 30, max: 200 },
  weightKg: { min: 1, max: 500 },
};

const metricsSchema = (t: TFunction<'doctorAgenda'>) =>
  z.object({
    metrics: z
      .object({
        systolic: optionalNumber({
          ...LIMITS.systolic,
          format: t('complete.errors.systolicFormat'),
          range: t('complete.errors.systolicRange', LIMITS.systolic),
        }),
        diastolic: optionalNumber({
          ...LIMITS.diastolic,
          format: t('complete.errors.diastolicFormat'),
          range: t('complete.errors.diastolicRange', LIMITS.diastolic),
        }),
        weightKg: optionalNumber({
          ...LIMITS.weightKg,
          decimals: 2,
          format: t('complete.errors.weightFormat'),
          precision: t('complete.errors.weightPrecision'),
          range: t('complete.errors.weightRange', LIMITS.weightKg),
        }),
      })
      .superRefine(
        ({ systolic, diastolic }, ctx) => {
          if (systolic === undefined && diastolic !== undefined)
            ctx.addIssue({
              code: 'custom',
              path: ['systolic'],
              message: t('complete.errors.systolicMissing'),
            });
          else if (systolic !== undefined && diastolic === undefined)
            ctx.addIssue({
              code: 'custom',
              path: ['diastolic'],
              message: t('complete.errors.diastolicMissing'),
            });
          else if (typeof systolic === 'number' && typeof diastolic === 'number' && systolic <= diastolic)
            ctx.addIssue({
              code: 'custom',
              path: ['systolic'],
              message: t('complete.errors.pressureOrder'),
            });
        },
        { when: () => true },
      )
      .transform(({ systolic, diastolic, weightKg }): HealthMetricsInput | undefined => {
        const metrics = {
          ...(systolic !== undefined && diastolic !== undefined && { systolic, diastolic }),
          ...(weightKg !== undefined && { weightKg }),
        };
        return Object.keys(metrics).length > 0 ? metrics : undefined;
      }),
  });

type MetricsSchema = ReturnType<typeof metricsSchema>;

type MetricsValues = z.input<MetricsSchema>;

const FIELDS = ['metrics.systolic', 'metrics.diastolic', 'metrics.weightKg'] as const;

interface CompleteFormProps {
  loading: boolean;
  onSubmit: (metrics: HealthMetricsInput | undefined) => Promise<void>;
  onClose: () => void;
}

function CompleteForm({
  loading,
  onSubmit,
  onClose,
  firstFieldRef,
}: CompleteFormProps & { firstFieldRef: RefObject<HTMLInputElement | null> }) {
  const { t } = useTranslation('doctorAgenda');
  const schema = useMemo(() => metricsSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors },
  } = useForm<MetricsValues, unknown, z.output<MetricsSchema>>({
    resolver: zodResolver(schema),
    defaultValues: { metrics: { systolic: '', diastolic: '', weightKg: '' } },
  });
  const { alert, run } = useFormSubmit({ getErrors, setError, trigger }, FIELDS, (error) => {
    if (!isStale(error)) return false;
    onClose();
    return true;
  });
  const submit = handleSubmit(({ metrics }) => run(() => onSubmit(metrics)));
  const pressure = { inputMode: 'numeric', autoComplete: 'off' } as const;
  const systolic = register('metrics.systolic');

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <fieldset disabled={loading} className="flex min-w-0 flex-col gap-4">
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="text-text mb-3 text-[0.9375rem] font-semibold">{t('complete.pressure')}</legend>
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
      </fieldset>
      <Reveal value={alert} className="[--reveal-gap:--spacing(4)]">
        {(message) => <FormAlert>{message}</FormAlert>}
      </Reveal>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" disabled={loading} onClick={onClose}>
          {t('complete.back')}
        </Button>
        <Button type="submit" loading={loading} loadingLabel={t('complete.submitting')}>
          {t('complete.title')}
        </Button>
      </div>
    </form>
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
  return (
    <Dialog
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
        />
      )}
    </Dialog>
  );
}
