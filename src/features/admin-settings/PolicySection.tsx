import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDropdown } from '@components/forms/FormFields';
import {
  FormAlert,
  QueryError,
  Reveal,
  SettingRow,
  Skeleton,
  Swap,
  type DropdownOption,
} from '@components/ui';
import { i18n } from '@lib/i18n';
import type adminSettings from '@/locales/pt/adminSettings.json';
import { catalogMessages } from './catalog-messages';
import type { PolicyValues } from './settings-schemas';
import { SettingsCard } from './SettingsCard';
import { POLICY_CARD_ID, POLICY_FORM_ID, type PolicySettings } from './usePolicySettings';

type HintKey = keyof typeof adminSettings.policy.hints;

type CountUnit =
  'minute' | 'hour' | 'day' | 'week' | 'year' | 'time' | 'booking' | 'appointment' | 'exam' | 'specialty';

interface PolicyRow {
  name: keyof PolicyValues;
  label: (value: number) => string;
  presets: readonly (readonly [value: number, hint?: HintKey])[];
}

const count = (unit: CountUnit, value: number) =>
  i18n.t(`adminSettings:policy.units.${unit}`, { count: value });

const hoursBefore = (hours: number) =>
  hours === 0
    ? i18n.t('adminSettings:policy.noDeadline')
    : i18n.t('adminSettings:policy.before', { time: count('hour', hours) });

const leadTime = (minutes: number) => {
  if (minutes === 0) return i18n.t('adminSettings:policy.noLead');
  if (minutes % 60 !== 0) return count('minute', minutes);
  return count('hour', minutes / 60);
};

const hoursAfter = (hours: number) => {
  if (hours % 168 === 0) return i18n.t('adminSettings:policy.after', { time: count('week', hours / 168) });
  if (hours % 24 === 0) return i18n.t('adminSettings:policy.after', { time: count('day', hours / 24) });
  return i18n.t('adminSettings:policy.after', { time: count('hour', hours) });
};

const keptFor = (days: number) => (days % 365 === 0 ? count('year', days / 365) : count('day', days));

const activeLimit = (unit: CountUnit) => ({
  label: (value: number) => count(unit, value),
  presets: [[1], [2], [3], [5, 'recommended'], [10], [20], [50, 'max']] as const,
});

const BOOKING_ROWS: readonly PolicyRow[] = [
  {
    name: 'minLeadMinutes',
    label: leadTime,
    presets: [
      [0, 'untilLastSlot'],
      [30, 'halfHourBefore'],
      [60, 'hourBefore'],
      [120, 'sameDayFits'],
      [720, 'halfDayBefore'],
      [1440, 'dayBefore'],
      [2880, 'twoDaysBefore'],
    ],
  },
  {
    name: 'bookingHorizonDays',
    label: (days) => count('day', days),
    presets: [
      [30, 'oneMonth'],
      [60, 'twoMonths'],
      [90, 'threeMonths'],
      [180, 'sixMonths'],
      [365, 'oneYear'],
    ],
  },
  {
    name: 'appointmentLateWindowHours',
    label: hoursBefore,
    presets: [
      [0, 'untilScheduled'],
      [12, 'flexible'],
      [24, 'recommended'],
      [48, 'stricter'],
    ],
  },
  {
    name: 'examLateWindowHours',
    label: hoursBefore,
    presets: [[0, 'untilScheduled'], [2, 'recommended'], [12], [24], [48, 'stricter']],
  },
  {
    name: 'maxReschedules',
    label: (times) => (times === 0 ? i18n.t('adminSettings:policy.notAllowed') : count('time', times)),
    presets: [[0, 'cancelAndRebook'], [1], [2], [3], [5]],
  },
  { name: 'maxActiveBookings', ...activeLimit('booking') },
  { name: 'maxActiveAppointments', ...activeLimit('appointment') },
  { name: 'maxActiveExams', ...activeLimit('exam') },
];

const ROUTINE_ROWS: readonly PolicyRow[] = [
  {
    name: 'reminderLeadHours',
    label: hoursBefore,
    presets: [[1], [2], [6], [12], [24, 'recommended'], [48], [72], [168, 'weekBefore']],
  },
  {
    name: 'autoCompleteAfterHours',
    label: hoursAfter,
    presets: [[24], [48], [72, 'recommended'], [168], [336], [720, 'max']],
  },
];

const RETENTION_ROWS: readonly PolicyRow[] = [
  {
    name: 'notificationRetentionDays',
    label: keptFor,
    presets: [[7, 'min'], [30], [90, 'recommended'], [180], [365], [730, 'max']],
  },
  {
    name: 'auditRetentionDays',
    label: keptFor,
    presets: [[30, 'min'], [90], [180, 'recommended'], [365], [730], [1825, 'max']],
  },
];

const DOCTOR_ROWS: readonly PolicyRow[] = [
  {
    name: 'maxDoctorSpecialties',
    label: (value) => count('specialty', value),
    presets: [[1], [2, 'brazilRule'], [3], [5], [10, 'max']],
  },
];

const GROUPS = [
  { id: POLICY_CARD_ID, key: 'booking', rows: BOOKING_ROWS },
  { id: 'medicos', key: 'doctors', rows: DOCTOR_ROWS },
  { id: 'rotinas', key: 'routines', rows: ROUTINE_ROWS },
  { id: 'retencao', key: 'retention', rows: RETENTION_ROWS },
] as const;

function optionsOf({ label, presets }: PolicyRow, current: number): DropdownOption[] {
  const values = presets.some(([value]) => value === current) ? presets : [...presets, [current] as const];
  return [...values]
    .sort(([a], [b]) => a - b)
    .map(([value, hint]) => ({
      value: String(value),
      label: label(value),
      hint: hint && i18n.t(`adminSettings:policy.hints.${hint}`),
    }));
}

export function PolicySection({ policy: { query, form } }: { policy: PolicySettings }) {
  const { t } = useTranslation('adminSettings');
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (form.alert) alertRef.current?.scrollIntoView({ block: 'center' });
  }, [form.alert, form.formState.submitCount]);
  const saved = query.data;
  const content = !saved ? (
    <SettingsCard id={POLICY_CARD_ID} title={t('policy.groups.booking')} flush={false}>
      {query.isPending && <Skeleton className="h-80" />}
      {query.isError && (
        <QueryError error={query.error} messages={catalogMessages} onRetry={() => void query.refetch()} />
      )}
    </SettingsCard>
  ) : (
    <form
      id={POLICY_FORM_ID}
      aria-label={t('policy.formLabel')}
      noValidate
      onSubmit={(event) => void form.onSubmit(event)}
      className="flex flex-col gap-4 lg:gap-5"
    >
      {GROUPS.map((group, index) => (
        <SettingsCard key={group.id} id={group.id} title={t(`policy.groups.${group.key}`)} flush={false}>
          <div className="-mt-1 -mb-1.5 flex flex-col">
            {group.rows.map((row) => (
              <SettingRow
                key={row.name}
                className="border-border flex-wrap gap-x-4 gap-y-2.5 py-3.5 not-first:border-t lg:flex-nowrap"
                title={t(`policy.rows.${row.name}.title`)}
                meta={t(`policy.rows.${row.name}.description`)}
                trailing={
                  <div className="w-full shrink-0 lg:w-[210px]">
                    <FormDropdown
                      control={form.control}
                      name={row.name}
                      numeric
                      label={t(`policy.rows.${row.name}.title`)}
                      labelHidden
                      placeholder={t(`policy.rows.${row.name}.title`)}
                      disabled={form.formState.isSubmitting}
                      options={optionsOf(row, saved[row.name])}
                    />
                  </div>
                }
              />
            ))}
            <Reveal value={index === GROUPS.length - 1 && form.alert}>
              {(message) => (
                <div ref={alertRef} className="pt-1 pb-4">
                  <FormAlert>{message}</FormAlert>
                </div>
              )}
            </Reveal>
          </div>
        </SettingsCard>
      ))}
    </form>
  );

  return <Swap state={saved ? 'ready' : query.isPending ? 'loading' : 'error'}>{content}</Swap>;
}
