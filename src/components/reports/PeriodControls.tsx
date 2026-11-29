import { useEffect, useRef, useState } from 'react';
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

const REVERSED_MESSAGE = 'A data final deve ser igual ou posterior à inicial.';

type Draft = { from: string; to: string };
type DraftErrors = Partial<Record<keyof Draft, string>>;

function validate({ from, to }: Draft, config: PeriodRules): DraftErrors {
  const limits = config.limits();
  const issues: DraftErrors = {};
  if (from !== '' && !isDateWithin(from, limits)) issues.from = config.outOfRange;
  if (to !== '' && !isDateWithin(to, limits)) issues.to = config.outOfRange;
  if (issues.from || issues.to || from === '' || to === '') return issues;
  if (from > to) return { to: REVERSED_MESSAGE };
  if (daysBetween(from, to) >= config.maxDays)
    return { to: `Escolha um período de no máximo ${config.maxDays} dias.` };
  return issues;
}

interface CustomPeriodProps {
  config: PeriodRules;
  period: Period;
  errors: FieldErrors;
  onApply: (period: Period) => void;
}

function CustomPeriodForm({ config, period, errors, onApply }: CustomPeriodProps) {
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
      aria-label="Período personalizado"
      className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-x-2 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] xl:w-auto xl:grid-cols-[10.5rem_auto_10.5rem_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        const found = validate(draft, config);
        setIssues(found);
        if (!found.from && !found.to) onApply(draft);
      }}
    >
      <p aria-hidden className={cx(overline, 'col-span-full -mb-1')}>
        Personalizado
      </p>
      <Input
        ref={fromRef}
        labelHidden
        type="date"
        label="De"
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
        label="Até"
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
        Aplicar
      </Button>
    </form>
  );
}

interface PeriodControlsProps<T extends string> {
  errors: FieldErrors;
  config: PeriodConfig<T>;
}

export function PeriodControls<T extends string>({ errors, config }: PeriodControlsProps<T>) {
  const { period, preset, setPreset, setPeriod } = usePeriod(config);
  return (
    <Card className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between xl:gap-6">
      <RadioChips
        scroll
        variant="segment"
        legend="Período"
        options={config.presets}
        value={preset}
        onValueChange={setPreset}
      />
      <div className="border-border border-t pt-4 xl:border-0 xl:pt-0">
        <CustomPeriodForm
          key={`${period.from}|${period.to}`}
          config={config}
          period={period}
          errors={errors}
          onApply={(next) => setPeriod(next)}
        />
      </div>
    </Card>
  );
}
