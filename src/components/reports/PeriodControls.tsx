import { useEffect, useRef, useState } from 'react';
import { Button, Card, Input, RadioChips } from '@components/ui';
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
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
      onSubmit={(event) => {
        event.preventDefault();
        const found = validate(draft, config);
        setIssues(found);
        if (!found.from && !found.to) onApply(draft);
      }}
    >
      <Input
        ref={fromRef}
        type="date"
        label="De"
        value={draft.from}
        {...limits}
        error={fromError}
        onChange={(event) => {
          setIssues({});
          setDraft({ ...draft, from: event.target.value });
        }}
        className="sm:flex-1"
      />
      <Input
        ref={toRef}
        type="date"
        label="Até"
        value={draft.to}
        {...limits}
        error={toError}
        onChange={(event) => {
          setIssues({});
          setDraft({ ...draft, to: event.target.value });
        }}
        className="sm:flex-1"
      />
      <Button
        type="submit"
        variant="secondary"
        className="sm:mt-[1.59375rem] sm:min-h-[50px] lg:min-h-[42px]"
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
    <Card className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
      <RadioChips legend="Período" options={config.presets} value={preset} onValueChange={setPreset} />
      <CustomPeriodForm
        key={`${period.from}|${period.to}`}
        config={config}
        period={period}
        errors={errors}
        onApply={(next) => setPeriod(next)}
      />
    </Card>
  );
}
