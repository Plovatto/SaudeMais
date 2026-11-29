import type { TFunction } from 'i18next';
import type { Control } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { LuClock } from 'react-icons/lu';
import { FormDropdown } from '@components/forms/FormFields';
import { SectionCard, type DropdownOption } from '@components/ui';
import { intlText } from '@lib/intl';
import type { DoctorSchedule } from './schedule-api';
import { DURATIONS, isDuration, type ScheduleValues } from './schedule-schema';

interface DurationCardProps {
  control: Control<ScheduleValues>;
  schedule: DoctorSchedule;
  slots: number;
}

function durationOptions(t: TFunction<'doctorSchedule'>, specialty: number): DropdownOption[] {
  return [...DURATIONS, ...(isDuration(specialty) ? [] : [specialty])]
    .sort((a, b) => a - b)
    .map((value) => {
      const hint = isDuration(value) ? t(`duration.hints.${value}`) : '';
      return {
        value: String(value),
        label: intlText('units.minutes', { value: String(value) }),
        hint: value === specialty ? [hint, t('duration.specialty')].filter(Boolean).join(' · ') : hint,
      };
    });
}

export function DurationCard({ control, schedule, slots }: DurationCardProps) {
  const { t } = useTranslation('doctorSchedule');
  return (
    <SectionCard title={t('duration.title')}>
      <FormDropdown
        control={control}
        name="appointmentDurationMin"
        numeric
        label={t('duration.label')}
        placeholder={t('duration.placeholder')}
        icon={<LuClock />}
        options={durationOptions(t, schedule.specialtyDurationMin)}
      />
      <p className="text-text-secondary text-[0.8125rem]">
        <Trans
          t={t}
          i18nKey="duration.offer"
          count={slots}
          components={{ strong: <strong className="text-text font-semibold tabular-nums" /> }}
        />
      </p>
    </SectionCard>
  );
}
