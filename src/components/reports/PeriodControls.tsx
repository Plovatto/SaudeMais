import type { TFunction } from 'i18next';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowRight } from 'react-icons/lu';
import { Button, Card, Input, RadioChips } from '@components/ui';
import { overline } from '@components/ui/styles';
import { cx } from '@lib/cx';
import type { FieldErrors } from '@lib/api/api-error';
import { daysBetween, isDateWithin } from '@lib/date';
import type { PeriodConfig } from './report-periods';

type PeriodRules = Pick<PeriodConfig, 'limits' | 'outOfRange' | 'maxDays'>;
import type { Period } from './reports-api';
import { usePeriod } from './usePeriod';

type Draft = { from: string; to: string };
type DraftErrors = Partial<Record<keyof Draft, string>>;

function validate({ from, to }: Draft, config: PeriodRules, t: TFunction<'reports'>): DraftErrors {
  const limits = config.limits();
  const issues: DraftErrors = {};
  if (from !== '' && !isDateWithin(from, limits)) issues.from = config.outOfRange;
  if (to !== '' && !isDateWithin(to, limits)) issues.to = config.outOfRange;
  if (issues.from || issues.to || from === '' || to === '') return issues;
  if (from > to) return { to: t('period.reversed') };
  if (daysBetween(from, to) >= config.maxDays) return { to: t('period.tooLong', { max: config.maxDays }) };
  return issues;
}

interface CustomPeriodProps {
  config: PeriodRules;
  period: Period;
  errors: FieldErrors;
  onApply: (period: Period) => void;
}

function CustomPeriodForm({ config, period, errors, onApply }: CustomPeriodProps) {
  const { t } = useTranslation('reports');
  const [draft, setDraft] = useState(period);
  const [issues, setIssues] = useState<DraftErrors>({});
  const limits = config.limits();
  const fromError = issues.from ?? errors['from'];
  const toError = issues.to ?? errors['to'];
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (fromError) fromRef.current?.focus();
    else if (toError) toRef.current?.focus();
  }, [fromError, toError]);

  return (
    <form
      noValidate
      aria-label={t('period.customAria')}
      className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-x-2 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] @min-[56rem]/period:w-auto @min-[56rem]/period:grid-cols-[10.5rem_auto_10.5rem_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        const found = validate(draft, config, t);
        setIssues(found);
        if (!found.from && !found.to) onApply(draft);
      }}
    >
      <p aria-hidden className={cx(overline, 'col-span-full -mb-1')}>
        {t('period.custom')}
      </p>
      <Input
        ref={fromRef}
        labelHidden
        type="date"
        label={t('period.from')}
        value={draft.from}
        {...limits}
        error={fromError}
        onChange={(event) => {
          setIssues({});
          setDraft({ ...draft, from: event.target.value });
        }}
      />
      <LuArrowRight aria-hidden className="text-text-muted mt-[14px] size-4 lg:mt-[13px]" />
      <Input
        ref={toRef}
        labelHidden
        type="date"
        label={t('period.to')}
        value={draft.to}
        {...limits}
        error={toError}
        onChange={(event) => {
          setIssues({});
          setDraft({ ...draft, to: event.target.value });
        }}
      />
      <Button
        type="submit"
        variant="soft"
        className="max-sm:col-span-full sm:ms-1 sm:min-h-11 lg:min-h-[42px]"
      >
        {t('period.apply')}
      </Button>
    </form>
  );
}

interface PeriodControlsProps<T extends string> {
  errors: FieldErrors;
  config: PeriodConfig<T>;
}

export function PeriodControls<T extends string>({ errors, config }: PeriodControlsProps<T>) {
  const { t } = useTranslation('reports');
  const { period, preset, setPreset, setPeriod } = usePeriod(config);
  return (
    <div className="@container/period">
      <Card className="flex flex-col gap-4 @min-[56rem]/period:flex-row @min-[56rem]/period:items-end @min-[56rem]/period:justify-between @min-[56rem]/period:gap-6">
        <RadioChips
          scroll
          variant="segment"
          legend={t('period.legend')}
          options={config.presets}
          value={preset}
          onValueChange={setPreset}
        />
        <div className="border-border border-t pt-4 @min-[56rem]/period:border-0 @min-[56rem]/period:pt-0">
          <CustomPeriodForm
            key={`${period.from}|${period.to}`}
            config={config}
            period={period}
            errors={errors}
            onApply={(next) => setPeriod(next)}
          />
        </div>
      </Card>
    </div>
  );
}
