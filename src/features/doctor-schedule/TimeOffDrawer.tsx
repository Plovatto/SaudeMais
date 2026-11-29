import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type RefObject } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuCalendar, LuPencilLine } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { Drawer, Input, useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { timeOffApi, timeOffQuery, type ScheduleWarning, type TimeOffBody } from './schedule-api';
import {
  REASON_MAX,
  timeOffLimits,
  timeOffSchema,
  toTimeOffBody,
  type TimeOffValues,
} from './time-off-schema';

interface TimeOffFormProps {
  loading: boolean;
  onSubmit: (body: TimeOffBody) => Promise<void>;
  onClose: () => void;
}

function TimeOffForm({ loading, onSubmit, onClose }: TimeOffFormProps) {
  const { t } = useTranslation('doctorSchedule');
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<TimeOffValues>({
    resolver: zodResolver(timeOffSchema),
    defaultValues: { date: '', reason: '' },
  });
  const { alert, run } = useFormSubmit({ getErrors, setError, trigger }, ['date', 'reason']);
  const submit = handleSubmit((values) => run(() => onSubmit(toTimeOffBody(values))));

  return (
    <FormShell
      onSubmit={submit}
      alert={alert}
      submitting={loading || isSubmitting}
      onCancel={onClose}
      submitLabel={t('timeOff.submit')}
    >
      <p className="text-text-secondary text-[0.8125rem]">{t('timeOff.intro')}</p>
      <Input
        label={t('timeOff.date')}
        type="date"
        icon={<LuCalendar />}
        {...timeOffLimits()}
        error={errors.date?.message}
        {...register('date')}
      />
      <Input
        label={t('timeOff.reason')}
        icon={<LuPencilLine />}
        hint={t('timeOff.reasonHint')}
        placeholder={t('timeOff.reasonPlaceholder')}
        maxLength={REASON_MAX}
        error={errors.reason?.message}
        {...register('reason')}
      />
    </FormShell>
  );
}

export interface TimeOffDrawerProps {
  open: boolean;
  fallbackFocus: RefObject<HTMLElement | null>;
  onClose: () => void;
  onCreated: (date: string, warnings: ScheduleWarning[]) => void;
}

export function TimeOffDrawer({ open, fallbackFocus, onClose, onCreated }: TimeOffDrawerProps) {
  const { t } = useTranslation('doctorSchedule');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const create = async (body: TimeOffBody) => {
    setSubmitting(true);
    try {
      const { warnings } = await timeOffApi.create(body);
      await queryClient.invalidateQueries({ queryKey: timeOffQuery.queryKey });
      onCreated(body.date, warnings);
      onClose();
      show({ message: t('timeOff.created'), tone: 'success' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('timeOff.drawerTitle')}
      dismissible={!submitting}
      fallbackFocus={fallbackFocus}
    >
      {open && <TimeOffForm loading={submitting} onSubmit={create} onClose={onClose} />}
    </Drawer>
  );
}
