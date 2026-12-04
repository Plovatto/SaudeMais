import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendar, LuCheck } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import {
  Button,
  CtaBar,
  ctaButton,
  FieldError,
  FormAlert,
  MonthCalendar,
  QueryError,
  Reveal,
  SectionCard,
  Skeleton,
  Swap,
  Textarea,
} from '@components/ui';
import { footerBar, sectionPad } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { todayInSaoPaulo } from '@lib/date';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { FREE_TEXT_MAX } from '@lib/validation/text';
import { SlotPicker } from './SlotPicker';
import type { BookingFormState } from './useBookingForm';

const whenGrid = 'grid @min-[520px]:grid-cols-[300px_minmax(0,1fr)]';

const FULL_WIDTH = 'w-full';

const SHORT_SUBMIT = cx(
  ctaButton,
  'data-[ready=false]:border-transparent data-[ready=false]:bg-surface-strong data-[ready=false]:text-text-secondary data-[ready=false]:opacity-100',
);

export const fieldGrid = 'grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-4';

interface WhenCardProps {
  booking: BookingFormState;
  emptyNote: string;
  title?: string;
  hint?: string | undefined;
  current?: string | undefined;
}

export function WhenCard({ booking, emptyNote, title, hint, current }: WhenCardProps) {
  const { t } = useTranslation('booking', { keyPrefix: 'shared' });
  const { days, slots, loading, loadingMore, failure, retry, empty, reach, showUntil, sourceKey, messages } =
    booking.slots;
  const { t: calendarText } = useTranslation('booking', { keyPrefix: 'calendar' });
  const openDays = new Set(days.map((day) => day.date));
  const firstDay = days[0]?.date ?? todayInSaoPaulo();
  const lastDay = days.at(-1)?.date ?? todayInSaoPaulo();
  const error = booking.errors.date ?? booking.errors.startsAt;
  const errorId = useId();
  const blocked = days.length === 0 ? failure : null;
  const state = loading ? 'loading' : blocked ? 'error' : empty ? 'empty' : 'ready';
  return (
    <SectionCard
      title={title ?? t('whenTitle')}
      className="@container"
      flush
      action={hint && <span className="text-text-muted text-[0.8125rem]">{hint}</span>}
    >
      <Swap state={state}>
        {loading ? (
          <div className={cx(whenGrid, 'gap-4', sectionPad)}>
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        ) : blocked ? (
          <QueryError padded error={blocked} messages={messages} onRetry={retry} />
        ) : empty ? (
          <div className={sectionPad}>
            <FormAlert tone="warning" role="note">
              {emptyNote}
            </FormAlert>
          </div>
        ) : (
          <div className={whenGrid}>
            <div className={cx('min-w-0', sectionPad)}>
              <MonthCalendar
                key={sourceKey}
                label={calendarText('label')}
                isOpen={(date) => openDays.has(date)}
                marked
                from={firstDay}
                to={reach && reach > lastDay ? reach : lastDay}
                closedNote={calendarText('noSlots')}
                loadingLabel={calendarText('loadingSlots')}
                selected={booking.date}
                onSelect={booking.pickDate}
                loading={loadingMore}
                onShowMonth={showUntil}
                focusRef={booking.focusRef('date')}
                describedBy={booking.errors.date ? errorId : undefined}
              />
            </div>
            <div
              className={cx(
                sectionPad,
                'border-border min-w-0 border-t @min-[520px]:border-s @min-[520px]:border-t-0',
              )}
            >
              <Swap state={booking.date ? 'slots' : 'hint'}>
                {booking.date ? (
                  <SlotPicker
                    key={booking.date}
                    date={booking.date}
                    slots={slots}
                    value={booking.startsAt}
                    onPick={booking.pickSlot}
                    current={current}
                    focusRef={booking.focusRef('startsAt')}
                    describedBy={booking.errors.startsAt ? errorId : undefined}
                  />
                ) : (
                  <p
                    ref={booking.focusRef('startsAt')}
                    tabIndex={-1}
                    className="text-text-muted text-[0.8125rem] focus-visible:outline-none"
                  >
                    {t('pickDayHint')}
                  </p>
                )}
              </Swap>
            </div>
            <Reveal value={blocked ? null : failure} className="@min-[520px]:col-span-2">
              {(problem) => <QueryError padded error={problem} messages={messages} onRetry={retry} />}
            </Reveal>
            <Reveal value={error || null} className="@min-[520px]:col-span-2">
              {(message) => (
                <div className="px-4 pb-4 lg:px-5">
                  <FieldError id={errorId}>{message}</FieldError>
                </div>
              )}
            </Reveal>
          </div>
        )}
      </Swap>
    </SectionCard>
  );
}

function NotesField({
  booking,
  placeholder,
  labelHidden = false,
}: {
  booking: BookingFormState;
  placeholder: string;
  labelHidden?: boolean;
}) {
  const { t } = useTranslation(['booking', 'common']);
  return (
    <Textarea
      label={t('booking:shared.notes')}
      labelNote={t('common:status.optionalNote')}
      labelHidden={labelHidden}
      placeholder={placeholder}
      rows={3}
      maxLength={FREE_TEXT_MAX}
      {...booking.field('notes')}
    />
  );
}

interface BookingSummary {
  title: string;
  details: ReactNode;
  line: string | null;
  sub: string;
  note: string;
}

interface BookingFormProps {
  label: string;
  heading: { title: string; subtitle: string };
  booking: BookingFormState;
  submitLabel: string;
  shortLabel: string;
  summary: BookingSummary;
  notesPlaceholder?: string | undefined;
  ready?: boolean;
  children: ReactNode;
}

export function BookingForm({
  label,
  heading,
  booking,
  submitLabel,
  shortLabel,
  summary,
  notesPlaceholder,
  ready = booking.startsAt !== '',
  children,
}: BookingFormProps) {
  const { t } = useTranslation('booking', { keyPrefix: 'shared' });
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const submit = (text: string, className: string, icon?: ReactNode) => (
    <Button
      type="submit"
      size="lg"
      icon={icon}
      loading={booking.submitting}
      loadingLabel={t('sending')}
      data-ready={ready}
      aria-disabled={!ready || booking.submitting || undefined}
      className={cx('data-[ready=true]:motion-safe:animate-ready transition-none', className)}
    >
      {text}
    </Button>
  );
  return (
    <>
      <PageHeader title={heading.title} subtitle={heading.subtitle} />
      <form
        aria-label={label}
        noValidate
        onSubmit={(event) => void booking.onSubmit(event)}
        className="@container"
      >
        <div className="grid items-start gap-4 lg:gap-5 @min-[900px]:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
            {children}
            {!desktop && notesPlaceholder !== undefined && (
              <SectionCard title={t('notes')} optional>
                <NotesField booking={booking} placeholder={notesPlaceholder} labelHidden />
              </SectionCard>
            )}
            <Reveal
              value={booking.banner || null}
              className="[--reveal-gap:--spacing(4)] lg:[--reveal-gap:--spacing(5)]"
            >
              {(banner) => <FormAlert>{banner}</FormAlert>}
            </Reveal>
          </div>
          {desktop ? (
            <SectionCard title={summary.title} raised className="motion-safe:animate-rise sticky top-4">
              {summary.details}
              {notesPlaceholder !== undefined && (
                <div className="border-border border-t pt-4">
                  <NotesField booking={booking} placeholder={notesPlaceholder} />
                </div>
              )}
              <div className={cx(footerBar, '-mx-5 -mb-5 flex flex-col gap-2.5 px-5 pt-4 pb-[18px]')}>
                {submit(submitLabel, FULL_WIDTH, <LuCheck />)}
                <p className="text-text-muted text-center text-xs">{summary.note}</p>
              </div>
            </SectionCard>
          ) : (
            <CtaBar
              icon={<LuCalendar />}
              title={summary.line ?? t('chooseDayTime')}
              muted={!summary.line}
              sub={summary.sub}
            >
              {submit(shortLabel, SHORT_SUBMIT)}
            </CtaBar>
          )}
        </div>
      </form>
    </>
  );
}
