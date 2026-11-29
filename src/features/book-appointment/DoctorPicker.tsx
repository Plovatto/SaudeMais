import { useId, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Avatar,
  FieldError,
  SearchInput,
  ListMessage,
  ListSkeleton,
  Reveal,
  RowText,
  SectionCard,
  stagger,
  Swap,
} from '@components/ui';
import type { ResponseOf } from '@lib/api/api-fetch';
import { cx } from '@lib/cx';
import { moveFocus } from '@lib/roving-index';
import { specialtyNames } from '@lib/specialty-names';

export type Doctor = ResponseOf<'/api/doctors', 'get'>['items'][number];

export interface DoctorPickerProps {
  doctors: Doctor[] | undefined;
  total?: number | undefined;
  value: string;
  onPick: (doctor: Doctor) => void;
  search: string;
  searched: string;
  onSearch: (search: string) => void;
  error?: string | undefined;
  focusRef?: Ref<HTMLDivElement>;
}

export function DoctorPicker({
  doctors,
  total = doctors?.length ?? 0,
  value,
  onPick,
  search,
  searched,
  onSearch,
  error,
  focusRef,
}: DoctorPickerProps) {
  const { t } = useTranslation('booking', { keyPrefix: 'appointment.doctors' });
  const errorId = useId();
  const hasChecked = doctors?.some((doctor) => doctor.id === value) ?? false;
  const shown = doctors?.length ?? 0;
  const more = doctors !== undefined && total > shown;
  return (
    <SectionCard
      title={t('title')}
      action={
        doctors && (
          <span className="text-text-muted text-[0.8125rem]">{t('available', { count: total })}</span>
        )
      }
    >
      <div className="-mt-1 lg:-mt-0.5">
        <SearchInput
          label={t('searchLabel')}
          placeholder={t('searchPlaceholder')}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault();
          }}
        />
      </div>
      <div
        ref={focusRef}
        tabIndex={-1}
        role="radiogroup"
        aria-label={t('title')}
        aria-busy={!doctors}
        aria-describedby={error ? errorId : undefined}
        onKeyDown={(event) => moveFocus(event, '[role="radio"]', 'vertical')}
        className={cx(
          'border-border -mx-4 max-h-[196px] overflow-y-auto border-t [mask-image:linear-gradient(to_bottom,#000_calc(100%-32px),transparent)] pb-3 focus-visible:outline-none lg:-mx-5 lg:max-h-[300px]',
          !error && !more && '-mb-5',
        )}
      >
        <Swap state={!doctors ? 'loading' : doctors.length === 0 ? 'empty' : 'list'}>
          {!doctors ? (
            <ListSkeleton />
          ) : doctors.length === 0 ? (
            <ListMessage>{searched ? t('emptySearch', { search: searched }) : t('empty')}</ListMessage>
          ) : (
            doctors.map((doctor, index) => {
              const selected = doctor.id === value;
              return (
                <button
                  key={doctor.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected || (!hasChecked && index === 0) ? 0 : -1}
                  onClick={() => onPick(doctor)}
                  className={cx(
                    'border-border relative flex w-full items-center gap-3.5 border-b px-4 py-3 text-start transition-colors duration-(--duration-fast) lg:px-5',
                    stagger(index),
                    selected
                      ? 'before:bg-role bg-[color-mix(in_oklab,var(--role-soft)_55%,var(--surface))] before:absolute before:inset-y-2.5 before:start-0 before:w-[3px] before:rounded-e-[3px]'
                      : 'can-hover:bg-surface-muted',
                  )}
                >
                  <span
                    aria-hidden
                    className={cx(
                      'bg-surface relative size-[18px] shrink-0 rounded-full border-[1.5px] transition-[border-color] duration-(--duration-fast)',
                      'after:border-role-strong after:absolute after:-inset-[1.5px] after:rounded-full after:border-[5px] after:transition-[opacity,scale] after:duration-(--duration-fast) after:ease-out',
                      selected
                        ? 'border-role-strong after:scale-100 after:opacity-100'
                        : 'border-border-field after:scale-75 after:opacity-0',
                    )}
                  />
                  <Avatar name={doctor.fullName} seed={doctor.id} />
                  <RowText
                    title={doctor.fullName}
                    meta={
                      <>
                        <span className="text-text-secondary block truncate">
                          {specialtyNames(doctor.specialties, true)}
                        </span>
                        <span className="block truncate">{doctor.unit.name}</span>
                      </>
                    }
                    titleClassName="truncate"
                    metaClassName="min-w-0"
                  />
                </button>
              );
            })
          )}
        </Swap>
      </div>
      <Reveal value={more || null} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <p className="text-text-muted text-center text-[0.8125rem]">
            {t(searched ? 'showingRefine' : 'showingSearch', { shown, total })}
          </p>
        )}
      </Reveal>
      <FieldError id={errorId}>{error}</FieldError>
    </SectionCard>
  );
}
