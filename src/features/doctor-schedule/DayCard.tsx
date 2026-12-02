import { useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react';
import { Controller, useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuCalendar, LuChevronDown } from 'react-icons/lu';
import { AnimatedList, Card, Collapse, IconButton, Reveal, Switch } from '@components/ui';
import { softTones, tile } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { weekdayName } from '@lib/date';
import { formatList } from '@lib/intl';
import { formatHours } from '@lib/number';
import { formatTimeRange } from '@lib/time-of-day';
import { AddButton } from './AddButton';
import { rangeError } from './range-errors';
import { RangeRow } from './RangeRow';
import type { UnitHours } from './schedule-api';
import {
  DAY_END,
  dayMinutes,
  MAX_RANGES,
  nextRange,
  rangePath,
  STEP,
  type ScheduleValues,
} from './schedule-schema';
import { timeOptions } from './time-options';

interface DayCardProps {
  form: UseFormReturn<ScheduleValues>;
  weekday: number;
  unit: UnitHours[number] | undefined;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}

const WEEKDAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

function Subline({ day }: { day: ScheduleValues['days'][number] }) {
  const { t } = useTranslation('doctorSchedule');
  if (!day.isActive) return t('day.off');
  if (day.ranges.length === 0) return t('day.noRanges');
  const ranges = [...day.ranges].sort((a, b) => a.startMin - b.startMin);
  return (
    <>
      <span className="tabular-nums">
        {formatList(ranges.map((item) => formatTimeRange(item.startMin, item.endMin)))}
      </span>
      <span className="whitespace-nowrap max-[35rem]:hidden"> · {formatHours(dayMinutes(day))}</span>
    </>
  );
}

export function DayCard({ form, weekday, unit, expanded, onExpandedChange }: DayCardProps) {
  const { t } = useTranslation('doctorSchedule');
  const titleId = useId();
  const bodyId = useId();
  const addHintId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const removedIndex = useRef<number | null>(null);
  const seen = useRef(new Map<string, { startMin: number; endMin: number }>());
  const { control, formState } = form;
  const { fields, append, remove } = useFieldArray({ control, name: `days.${weekday}.ranges` });
  const day = useWatch({ control, name: `days.${weekday}` });
  const open = unit?.openMin ?? 0;
  const close = unit?.closeMin ?? DAY_END;
  const options = useMemo(
    () => ({ start: timeOptions(open, close - STEP), end: timeOptions(open + STEP, close) }),
    [open, close],
  );
  const name = weekdayName(weekday);
  const inlineName = weekdayName(weekday, { inline: true });
  const full = fields.length >= MAX_RANGES;
  const next = full ? null : nextRange(day.ranges, unit);
  const errors = fields.map((_field, index) => rangeError(formState.errors, weekday, index));
  useLayoutEffect(() => {
    fields.forEach((field, index) => {
      const range = day.ranges[index];
      if (range) seen.current.set(field.id, { startMin: range.startMin, endMin: range.endMin });
    });
  }, [fields, day.ranges]);
  const rows = fields.map((field, index) => ({ id: field.id, index, error: errors[index] }));
  const canExpand = day.isActive || errors.some(Boolean);
  const isOpen = expanded && canExpand;
  const toggle = () => onExpandedChange(!isOpen);

  useEffect(() => {
    const index = removedIndex.current;
    const section = sectionRef.current;
    if (index === null || !section) return;
    removedIndex.current = null;
    const add = addRef.current;
    const removeButtons = section.querySelectorAll<HTMLButtonElement>('li:not([inert]) [data-remove-range]');
    const target =
      add && !add.disabled
        ? add
        : (removeButtons[index - 1] ??
          removeButtons[0] ??
          section.querySelector<HTMLElement>('[role="switch"]'));
    target?.focus();
  }, [fields]);

  return (
    <section ref={sectionRef} aria-labelledby={titleId}>
      <Card className="p-0">
        <div className={cx('flex items-center gap-3 px-4 py-3.5 lg:px-5 lg:py-4', isOpen && 'pb-3 lg:pb-3')}>
          <span aria-hidden className={cx(tile, !day.isActive && softTones.neutral)}>
            <LuCalendar />
          </span>
          <div
            onClick={canExpand ? toggle : undefined}
            className={cx('flex min-w-0 flex-1 flex-col gap-0.5', canExpand && 'cursor-pointer')}
          >
            <h2
              id={titleId}
              className={cx(
                'text-sm font-semibold',
                day.isActive ? 'text-text' : 'text-text-secondary',
                canExpand && 'can-hover:text-role-text',
              )}
            >
              {name}
            </h2>
            <p className="text-text-muted text-xs">
              <Subline day={day} />
            </p>
          </div>
          <span aria-hidden className="text-text-secondary text-xs font-semibold max-[35rem]:hidden">
            {day.isActive ? t('day.active') : t('day.inactive')}
          </span>
          <Controller
            control={control}
            name={`days.${weekday}.isActive`}
            render={({ field }) => (
              <Switch
                checked={field.value}
                onCheckedChange={(checked) => {
                  field.onChange(checked);
                  if (!checked) return;
                  const first = fields.length === 0 ? nextRange([], unit) : null;
                  if (first) append(first, { shouldFocus: false });
                  onExpandedChange(true);
                }}
                label={t(`day.serve.${WEEKDAY_KEYS[weekday] ?? 'sunday'}`)}
                labelHidden
                className="min-w-11 cursor-pointer justify-center"
              />
            )}
          />
          {canExpand ? (
            <IconButton
              label={t('day.hours', { day: inlineName })}
              icon={
                <LuChevronDown
                  className={cx(
                    'motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-in-out',
                    isOpen && 'rotate-180',
                  )}
                />
              }
              aria-expanded={isOpen}
              aria-controls={isOpen ? bodyId : undefined}
              onClick={toggle}
              className="aria-expanded:text-text-secondary -ms-1.5 cursor-pointer aria-expanded:bg-transparent"
            />
          ) : (
            <span aria-hidden className="-ms-1.5 size-11 shrink-0 lg:size-10" />
          )}
        </div>
        <Collapse open={isOpen} id={bodyId} className="flex flex-col gap-2.5 px-4 pb-4 lg:px-5 lg:pb-5">
          <p className="text-text-muted text-xs">
            {unit
              ? t('day.unitOpen', { hours: formatTimeRange(unit.openMin, unit.closeMin) })
              : t('day.unitClosed')}
          </p>
          <Reveal value={fields.length > 0 || null} className="[--reveal-gap:--spacing(2.5)]">
            {() => (
              <AnimatedList
                aria-label={t('day.ranges', { day: inlineName })}
                className="flex flex-col gap-2.5"
                items={rows}
                getKey={(row) => row.id}
                renderItem={(row, state) => (
                  <RangeRow
                    form={form}
                    weekday={weekday}
                    index={row.index}
                    dayName={name}
                    options={options}
                    error={row.error}
                    snapshot={state === 'leaving' ? seen.current.get(row.id) : undefined}
                    onRemove={() => {
                      removedIndex.current = row.index;
                      remove(row.index);
                    }}
                  />
                )}
              />
            )}
          </Reveal>
          <Reveal value={(day.isActive && unit) || null} className="[--reveal-gap:--spacing(2.5)]">
            {() => (
              <div className="flex flex-col gap-2.5">
                <AddButton
                  ref={addRef}
                  disabled={!next}
                  aria-describedby={next ? undefined : addHintId}
                  onClick={() => {
                    if (!next) return;
                    append(next, { focusName: `${rangePath(weekday, fields.length)}.startMin` });
                  }}
                >
                  {t('day.add')}
                </AddButton>
                <Reveal value={!next || null} className="[--reveal-gap:--spacing(2.5)]">
                  {() => (
                    <p id={addHintId} className="text-text-muted text-center text-xs">
                      {full ? t('day.full', { max: MAX_RANGES }) : t('day.noRoom')}
                    </p>
                  )}
                </Reveal>
              </div>
            )}
          </Reveal>
        </Collapse>
      </Card>
    </section>
  );
}
