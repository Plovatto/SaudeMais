import { zodResolver } from '@hookform/resolvers/zod';
import { usePrefetchQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuClock } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import {
  Button,
  CtaBar,
  ctaButton,
  FormAlert,
  QueryError,
  Reveal,
  Skeleton,
  Swap,
  useToast,
} from '@components/ui';
import { areas } from '@constants/areas';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { cx } from '@lib/cx';
import { queryKeys } from '@lib/query-keys';
import { DayCard } from './DayCard';
import { DurationCard } from './DurationCard';
import { applyRangeErrors, rangeErrorPaths, weekdayOf, type RangePath } from './range-errors';
import { scheduleApi, timeOffQuery, type DoctorSchedule, type ScheduleWarning } from './schedule-api';
import { DAY_ORDER, scheduleSchema, toBody, toValues, unitFor, type ScheduleValues } from './schedule-schema';
import { UnitClosuresCard } from './UnitClosuresCard';
import { useTimeOff } from './useTimeOff';
import { useWeeklySlots } from './useWeeklySlots';
import { WarningAlert } from './WarningAlert';

const SCHEDULE_FORM_ID = 'doctor-schedule-form';

const layout = 'grid items-start gap-4 @min-[880px]/columns:grid-cols-[minmax(0,1fr)_360px] lg:gap-5';

const column = 'flex min-w-0 flex-col gap-3.5';

function ScheduleHeader({ action }: { action?: ReactNode }) {
  const { t } = useTranslation('doctorSchedule');
  return (
    <PageHeader
      title={t('title')}
      subtitle={t('subtitle')}
      action={action}
      back
      backFallback={areas.doctor.base}
    />
  );
}

function ScheduleForm({ schedule }: { schedule: DoctorSchedule }) {
  const { t } = useTranslation(['doctorSchedule', 'common']);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const queryClient = useQueryClient();
  const { show } = useToast();
  const timeOff = useTimeOff();
  const warningRef = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState(schedule);
  const [warnings, setWarnings] = useState<ScheduleWarning[]>([]);
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(() => new Set());
  const [focusTarget, setFocusTarget] = useState<RangePath>();
  const schema = useMemo(() => scheduleSchema(base.unitHours), [base.unitHours]);
  const values = useMemo(() => toValues(base), [base]);
  const form = useForm<ScheduleValues>({ resolver: zodResolver(schema), values });
  const { control, setError, setFocus, reset, subscribe, trigger } = form;
  const { isDirty, isSubmitting, submitCount } = form.formState;
  if (schedule !== base && !isDirty && !isSubmitting) setBase(schedule);
  const slots = useWeeklySlots(control);

  const setDayExpanded = (weekday: number, open: boolean) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (open) next.add(weekday);
      else next.delete(weekday);
      return next;
    });

  const focusRanges = (paths: RangePath[]) => {
    setFocusTarget(paths[0]);
    setExpanded((current) => new Set([...current, ...paths.map(weekdayOf)]));
    return paths.length > 0;
  };

  const { alert, run } = useFormSubmit(form, [], (error) => focusRanges(applyRangeErrors(error, setError)));

  const onSubmit = form.handleSubmit(
    (values) =>
      run(async () => {
        setWarnings([]);
        const { warnings: outside, ...saved } = await scheduleApi.save(toBody(values, base));
        const active = document.activeElement;
        if (active instanceof HTMLButtonElement && active.form?.id === SCHEDULE_FORM_ID) active.form.focus();
        queryClient.setQueryData(queryKeys.doctorSchedule, saved);
        setBase(saved);
        reset(toValues(saved));
        setWarnings(outside);
        show({
          message: outside.length > 0 ? t('savedOutside', { count: outside.length }) : t('saved'),
          tone: outside.length > 0 ? 'info' : 'success',
        });
      }),
    (errors) => focusRanges(rangeErrorPaths(errors)),
  );

  useEffect(() => {
    if (!isSubmitting && focusTarget) setFocus(`${focusTarget}.startMin`);
  }, [focusTarget, isSubmitting, setFocus]);

  useEffect(() => {
    if (warnings.length > 0) warningRef.current?.scrollIntoView({ block: 'center' });
  }, [warnings]);

  useEffect(() => {
    if (submitCount === 0) return;
    return subscribe({
      formState: { values: true },
      callback: ({ name }) => {
        const weekday = /^days\.(\d+)/.exec(name ?? '')?.[1];
        if (weekday !== undefined) void trigger(`days.${Number(weekday)}.ranges`);
      },
    });
  }, [submitCount, subscribe, trigger]);

  const save = (label: string, className?: string) => (
    <Button
      type="submit"
      form={SCHEDULE_FORM_ID}
      icon={<LuCheck />}
      loading={isSubmitting}
      loadingLabel={t('saving')}
      className={className}
    >
      {label}
    </Button>
  );

  return (
    <>
      <ScheduleHeader action={desktop && isDirty && save(t('save'))} />
      <form
        data-cascade
        id={SCHEDULE_FORM_ID}
        tabIndex={-1}
        aria-label={t('formLabel')}
        noValidate
        onSubmit={(event) => {
          setFocusTarget(undefined);
          void onSubmit(event);
        }}
        className="@container/columns flex flex-col gap-4 outline-none lg:gap-5"
      >
        <WarningAlert
          ref={warningRef}
          warnings={warnings}
          summary={(count) => t('warnings.schedule', { count })}
        />
        <Reveal value={alert} className="[--reveal-gap:--spacing(4)]">
          {(message) => <FormAlert>{message}</FormAlert>}
        </Reveal>
        <fieldset data-cascade disabled={isSubmitting} className={cx(layout, 'min-w-0')}>
          <legend className="sr-only">{t('daysLegend')}</legend>
          <div data-cascade className={column}>
            {DAY_ORDER.map((weekday) => (
              <DayCard
                key={weekday}
                form={form}
                weekday={weekday}
                unit={unitFor(base.unitHours, weekday)}
                expanded={expanded.has(weekday)}
                onExpandedChange={(open) => setDayExpanded(weekday, open)}
              />
            ))}
          </div>
          <div data-cascade className="flex min-w-0 flex-col gap-4 lg:gap-5 @max-[880px]/columns:order-first">
            <DurationCard control={control} schedule={base} slots={slots} />
            {timeOff.card}
            <UnitClosuresCard />
          </div>
        </fieldset>
      </form>
      {timeOff.drawer}
      <CtaBar
        aboveNav
        open={!desktop && isDirty}
        icon={<LuClock />}
        title={t('ctaTitle')}
        sub={t('slotsPerWeek', { count: slots })}
      >
        {save(t('common:actions.save'), ctaButton)}
      </CtaBar>
    </>
  );
}

export function DoctorSchedulePage() {
  const { t } = useTranslation('doctorSchedule');
  usePrefetchQuery(timeOffQuery);
  const schedule = useQuery({
    queryKey: queryKeys.doctorSchedule,
    queryFn: ({ signal }) => scheduleApi.get(signal),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  return (
    <Swap state={schedule.data ? 'ready' : schedule.isPending ? 'loading' : 'error'}>
      {schedule.data ? (
        <ScheduleForm schedule={schedule.data} />
      ) : (
        <>
          <ScheduleHeader />
          {schedule.isPending && (
            <div className="@container/columns">
              <div className={layout} aria-busy>
                <span className="sr-only">{t('loading')}</span>
                <Skeleton className="rounded-card h-48 @min-[880px]/columns:order-last" />
                <div className={column}>
                  {DAY_ORDER.map((weekday) => (
                    <Skeleton key={weekday} className="rounded-card h-[74px]" />
                  ))}
                </div>
              </div>
            </div>
          )}
          {schedule.isError && (
            <QueryError
              error={schedule.error}
              messages={{ NOT_FOUND: t('notFound') }}
              onRetry={() => void schedule.refetch()}
            />
          )}
        </>
      )}
    </Swap>
  );
}
