import { useLayoutEffect, useRef, useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuChevronUp, LuPlus, LuX } from 'react-icons/lu';
import { AnimatedList, Dropdown, FormAlert, IconButton, Input, Reveal, StatusChip } from '@components/ui';
import { StepSection } from '@components/forms/StepSection';
import type { DoctorCatalog } from './useDoctorCatalog';
import type { DoctorSpecialtyValue } from './user-schemas';

type Move = 'up' | 'down' | 'remove';

export interface SpecialtyListFieldProps {
  value: DoctorSpecialtyValue[];
  onChange: (next: DoctorSpecialtyValue[]) => void;
  catalog: DoctorCatalog;
  error?: string | undefined;
  rqeErrors?: readonly (string | undefined)[] | undefined;
  disabled?: boolean;
  autoFocus?: boolean;
  editing?: boolean;
  focusRef?: Ref<HTMLButtonElement>;
}

const reorderButton = 'size-6 rounded-md text-base';

export function SpecialtyListField({
  value,
  onChange,
  catalog,
  error,
  rqeErrors,
  disabled = false,
  autoFocus = false,
  editing = false,
  focusRef,
}: SpecialtyListFieldProps) {
  const { t } = useTranslation('adminUsers', { keyPrefix: 'doctor.specialties' });
  const listRef = useRef<HTMLFieldSetElement>(null);
  const pending = useRef<{ key: string; move: Move } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const nameOf = (id: string) => catalog.specialties.find((item) => item.id === id)?.name ?? '';
  const council = catalog.councilOf(value[0]?.specialtyId ?? '');
  const listed = new Set(value.map((item) => item.specialtyId));
  const options = catalog.specialties
    .filter((item) => item.active && !listed.has(item.id) && (!council || item.council === council))
    .map((item) => ({ value: item.id, label: item.name }));
  const limit = catalog.specialtyLimit;
  const atLimit = limit !== undefined && value.length >= limit;
  const above = limit !== undefined && value.length > limit;
  const hint = [council ? t('hintCouncil', { council }) : t('hint'), editing && t('lockedHint')]
    .filter(Boolean)
    .join(' ');

  useLayoutEffect(() => {
    const target = pending.current;
    if (!target) return;
    pending.current = null;
    const row = [
      ...(listRef.current?.querySelectorAll<HTMLElement>('li:not([inert]) [data-key]') ?? []),
    ].find((item) => item.dataset.key === target.key);
    const button =
      row?.querySelector<HTMLButtonElement>(`[data-move="${target.move}"]:not(:disabled)`) ??
      row?.querySelector<HTMLButtonElement>('[data-move]:not(:disabled)') ??
      listRef.current?.querySelector<HTMLButtonElement>('[data-add] button');
    button?.focus();
  }, [value]);

  const move = (index: number, to: number) => {
    const item = value[index];
    if (!item) return;
    const next = value.filter((_, position) => position !== index);
    next.splice(to, 0, item);
    pending.current = { key: item.specialtyId, move: to < index ? 'up' : 'down' };
    setAnnouncement(t('moved', { name: nameOf(item.specialtyId), position: to + 1 }));
    onChange(next);
  };

  const remove = (index: number) => {
    const item = value[index];
    const neighbour = value[index + 1] ?? value[index - 1];
    if (!item) return;
    pending.current = { key: neighbour?.specialtyId ?? '', move: 'remove' };
    setAnnouncement(t('removed', { name: nameOf(item.specialtyId) }));
    onChange(value.filter((_, position) => position !== index));
  };

  const add = (specialtyId: string) => {
    if (!specialtyId) return;
    const full = limit !== undefined && value.length + 1 >= limit;
    if (full || options.length <= 1) pending.current = { key: specialtyId, move: 'remove' };
    setAnnouncement(t('added', { name: nameOf(specialtyId) }));
    onChange([...value, { specialtyId, rqe: '' }]);
  };

  return (
    <StepSection
      ref={listRef}
      className="@container"
      title={t('title')}
      hint={hint}
      aside={
        limit !== undefined && (
          <span
            className={
              above
                ? 'text-warning-text text-xs whitespace-nowrap tabular-nums'
                : 'text-text-muted text-xs whitespace-nowrap tabular-nums'
            }
          >
            {t('count', { count: value.length, limit })}
          </span>
        )
      }
    >
      <Reveal value={above || null} className="[--reveal-gap:--spacing(0)]">
        {() => (
          <FormAlert tone="warning" role="note">
            {t('aboveLimit', { count: value.length, limit })}
          </FormAlert>
        )}
      </Reveal>
      <AnimatedList
        as="ol"
        aria-label={t('title')}
        appear={false}
        className="border-border divide-border rounded-tile flex flex-col divide-y border empty:hidden"
        items={value.map((item, index) => ({ ...item, index }))}
        getKey={(item) => item.specialtyId}
        renderItem={(item, state) => {
          const leaving = state === 'leaving';
          const name = nameOf(item.specialtyId);
          const primary = item.index === 0 && !leaving;
          return (
            <div
              data-key={item.specialtyId}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-2 py-2.5 ps-1.5 pe-1.5 [grid-template-areas:'order_name_remove'_'order_rqe_remove'] @[30rem]:grid-cols-[auto_minmax(0,1fr)_9rem_auto] @[30rem]:[grid-template-areas:'order_name_rqe_remove']"
            >
              <div className="text-text-muted flex flex-col [grid-area:order]">
                <IconButton
                  label={t('moveUp', { name })}
                  icon={<LuChevronUp />}
                  data-move="up"
                  className={reorderButton}
                  disabled={disabled || leaving || item.index === 0}
                  onClick={() => move(item.index, item.index - 1)}
                />
                <IconButton
                  label={t('moveDown', { name })}
                  icon={<LuChevronDown />}
                  data-move="down"
                  className={reorderButton}
                  disabled={disabled || leaving || item.index === value.length - 1}
                  onClick={() => move(item.index, item.index + 1)}
                />
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 [grid-area:name]">
                <span className="text-text truncate text-sm font-semibold">{name}</span>
                {primary && (
                  <StatusChip tone="info" dot={false}>
                    {t('primary')}
                  </StatusChip>
                )}
              </div>
              <div className="[grid-area:rqe]">
                <Input
                  label={t('rqeLabel', { name })}
                  labelHidden
                  placeholder={t('rqePlaceholder')}
                  icon={<span className="text-text-muted text-xs font-semibold">{t('rqe')}</span>}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  boxClassName="min-h-9 lg:min-h-9 [&_input]:py-1.5"
                  disabled={disabled || leaving}
                  value={item.rqe}
                  error={leaving ? undefined : rqeErrors?.[item.index]}
                  onChange={(event) =>
                    onChange(
                      value.map((entry, position) =>
                        position === item.index ? { ...entry, rqe: event.target.value } : entry,
                      ),
                    )
                  }
                />
              </div>
              <IconButton
                label={t('remove', { name })}
                icon={<LuX />}
                data-move="remove"
                className="text-text-muted self-start [grid-area:remove] @[30rem]:self-center"
                disabled={disabled || leaving}
                onClick={() => remove(item.index)}
              />
            </div>
          );
        }}
      />
      <div data-add>
        <Dropdown
          ref={focusRef ?? null}
          label={t('add')}
          labelHidden
          placeholder={atLimit ? t('limitReached') : value.length === 0 ? t('choose') : t('add')}
          icon={<LuPlus />}
          options={options}
          value=""
          error={error}
          disabled={disabled || atLimit || options.length === 0}
          autoFocus={autoFocus}
          onChange={add}
        />
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </StepSection>
  );
}
