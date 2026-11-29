import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { FormAlert } from '@components/ui';
import { formatDateTime } from '@lib/date';
import type { ScheduleWarning } from './schedule-api';

export interface WarningAlertProps {
  warnings: readonly ScheduleWarning[];
  summary: (count: number) => string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export function WarningAlert({ warnings, summary, className, ref }: WarningAlertProps) {
  const { t } = useTranslation('doctorSchedule');
  if (warnings.length === 0) return null;
  const dates = warnings.map((warning) => formatDateTime(warning.startsAt)).join('; ');
  return (
    <div ref={ref} className={className}>
      <FormAlert tone="warning">
        {t('warnings.alert', { summary: summary(warnings.length), dates })}
      </FormAlert>
    </div>
  );
}
