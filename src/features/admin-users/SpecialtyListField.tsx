import { useId, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowDown, LuArrowUp, LuPlus, LuX } from 'react-icons/lu';
import { AnimatedList, Dropdown, FormAlert, IconButton, Input, Reveal, StatusChip } from '@components/ui';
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
  focusRef?: Ref<HTMLButtonElement>;
}

export function SpecialtyListField({
  value,
  onChange,
  catalog,
  error,
  rqeErrors,
  disabled = false,
  autoFocus = false,
  focusRef,
}: SpecialtyListFieldProps) {
  const { t } = useTranslation('adminUsers', { keyPrefix: 'doctor.specialties' });
  const titleId = useId();
  const listRef = useRef<HTMLDivElement>(null);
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
    <div ref={listRef} className="@container flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <span id={titleId} className="text-text text-[0.8125rem] font-semibold">
          {t('title')}
        </span>
        {limit !== undefined && (
          <span
            className={
              above ? 'text-warning-text text-xs tabular-nums' : 'text-text-muted text-xs tabular-nums'
            }
          >
            {t('count', { count: value.length, limit })}
          </span>
        )}
      </div>
      <Reveal value={above || null} className="[--reveal-gap:--spacing(0)]">
        {() => (
          <FormAlert tone="warning" role="note">
            {t('aboveLimit', { count: value.length, limit })}
          </FormAlert>
        )}
      </Reveal>
      <AnimatedList
        as="ol"
        aria-labelledby={titleId}
        appear={false}
        className="flex flex-col gap-2 empty:hidden"
        items={value.map((item, index) => ({ ...item, index }))}
        getKey={(item) => item.specialtyId}
        renderItem={(item, state) => {
          const leaving = state === 'leaving';
          const name = nameOf(item.specialtyId);
          const primary = item.index === 0 && !leaving;
          return (
            <div
              data-key={item.specialtyId}
              className="rounded-tile border-border bg-surface-muted grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border py-2 ps-3 pe-1.5 [grid-template-areas:'num_name_actions'_'._rqe_rqe'] @[30rem]:grid-cols-[auto_minmax(0,1fr)_7.5rem_auto] @[30rem]:[grid-template-areas:'num_name_rqe_actions']"
            >
              <span
                aria-hidden
                className="bg-surface text-text-secondary border-border grid size-7 place-items-center rounded-full border text-xs font-semibold tabular-nums [grid-area:num]"
              >
                {leaving ? null : item.index + 1}
              </span>
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 [grid-area:name]">
                <span className="text-text truncate text-sm font-medium">{name}</span>
                {primary && (
                  <StatusChip tone="info" dot={false}>
                    {t('primary')}
                  </StatusChip>
                )}
              </div>
              <div className="pe-1.5 [grid-area:rqe] @[30rem]:pe-0">
                <Input
                  label={t('rqeLabel', { name })}
                  labelHidden
                  placeholder={t('rqePlaceholder')}
                  icon={<span className="text-text-muted text-xs font-semibold">{t('rqe')}</span>}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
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
              <div className="flex items-center [grid-area:actions]">
                <IconButton
                  label={t('moveUp', { name })}
                  icon={<LuArrowUp />}
                  data-move="up"
                  disabled={disabled || leaving || item.index === 0}
                  onClick={() => move(item.index, item.index - 1)}
                />
                <IconButton
                  label={t('moveDown', { name })}
                  icon={<LuArrowDown />}
                  data-move="down"
                  disabled={disabled || leaving || item.index === value.length - 1}
                  onClick={() => move(item.index, item.index + 1)}
                />
                <IconButton
                  label={t('remove', { name })}
                  icon={<LuX />}
                  data-move="remove"
                  disabled={disabled || leaving}
                  onClick={() => remove(item.index)}
                />
              </div>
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
      <p className="text-text-muted -mt-1 text-xs">{council ? t('hintCouncil', { council }) : t('hint')}</p>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
