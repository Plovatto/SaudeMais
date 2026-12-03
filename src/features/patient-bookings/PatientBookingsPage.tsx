import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarX, LuFilterX, LuPlus } from 'react-icons/lu';
import { useBookedConfirmation } from '@components/booking-form/useBookedRedirect';
import { BookingRow } from '@components/bookings/BookingRow';
import { DetailPane } from '@components/bookings/DetailPane';
import { PagedResults } from '@components/bookings/PagedResults';
import { PageHeader } from '@components/layout/PageHeader';
import {
  AnimatedList,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Swap,
  TabPanel,
  Tabs,
  useToast,
} from '@components/ui';
import { rowGroupHeader } from '@components/ui/styles';
import { areas, BOOK_APPOINTMENT_PATH, BOOKING_PARAM } from '@constants/areas';
import { useListSelection } from '@hooks/useListSelection';
import { resetPageAnd } from '@hooks/usePageParam';
import { useSearchParam, useSetSearchParams } from '@hooks/useSearchParam';
import { useTabbedList } from '@hooks/useTabbedList';
import type { PatientBooking } from '@lib/api/models';
import { formatMonth } from '@lib/date';
import { groupConsecutive } from '@lib/group';
import { queryKeys } from '@lib/query-keys';
import { BookingDetail } from './BookingDetail';
import {
  activeCount,
  filterQuery,
  foundText,
  normalizeFilters,
  NO_FILTERS,
  type BookingFilters,
} from './booking-filters';
import { BookingsFilter } from './BookingsFilter';
import { getBooking, listBookings, type BookingListParams } from './bookings-api';
import { RatingSheet } from '@features/visit-ratings';
import { CancelDialog } from './CancelDialog';

const BOOK_URL = `${areas.patient.base}/${BOOK_APPOINTMENT_PATH}`;
const TABS_ID = 'patient-bookings';
const RESET_SELECTION = [BOOKING_PARAM];

const TABS = [
  { value: 'agendados', scope: 'upcoming' },
  { value: 'realizados', scope: 'past' },
] as const;

type TabValue = (typeof TABS)[number]['value'];

type MonthRow = { key: string; month: string; booking?: PatientBooking };

const monthRows = (items: PatientBooking[]): MonthRow[] =>
  groupConsecutive(items, (booking) => formatMonth(booking.startsAt)).flatMap(({ key, items: bookings }) => [
    { key: `month-${key}`, month: key },
    ...bookings.map((booking) => ({ key: booking.id, month: key, booking })),
  ]);

export function PatientBookingsPage() {
  const { t } = useTranslation('bookings');
  const [tipo] = useSearchParam('tipo');
  const [status] = useSearchParam('status');
  const setParams = useSetSearchParams();
  const detailId = useId();
  const raw = { tipo, status };
  const list = useTabbedList(
    TABS,
    ({ scope }, page) => {
      const params: BookingListParams = { scope, page, ...filterQuery(scope, raw) };
      return {
        queryKey: queryKeys.patient.bookings(params),
        queryFn: (signal: AbortSignal) => listBookings(params, signal),
      };
    },
    RESET_SELECTION,
  );
  const [cancelling, setCancelling] = useState<PatientBooking | null>(null);
  const [rating, setRating] = useState<PatientBooking | null>(null);
  const results = useRef<HTMLParagraphElement>(null);
  const counts = list.lastData?.counts;
  const valid = normalizeFilters(list.tab.scope, raw);
  const filtered = activeCount(valid) > 0 && !list.query.isPlaceholderData;
  const found = (total: number) => foundText(list.tab.scope, valid, total);
  const applyFilters = (next: BookingFilters) => setParams(next, resetPageAnd(RESET_SELECTION));
  const clearFilters = () => {
    applyFilters(NO_FILTERS);
    results.current?.focus();
  };
  const [selectedId, setSelectedId] = useSearchParam(BOOKING_PARAM);
  const listed = list.items?.find((booking) => booking.id === selectedId);
  const settled = list.items !== undefined && !list.query.isPlaceholderData && !list.query.isFetching;
  const loaded = useQuery({
    queryKey: queryKeys.patient.bookingById(selectedId),
    queryFn: ({ signal }) => getBooking(selectedId, signal),
    enabled: settled && selectedId !== '' && !listed,
  });
  const extra = !listed && loaded.data?.id === selectedId ? loaded.data : undefined;
  const resolving = selectedId !== '' && !listed && !extra;
  const candidates = extra && list.items ? [...list.items, extra] : list.items;
  const { desktop, selected, select, closeSheet } = useListSelection(
    BOOKING_PARAM,
    resolving ? undefined : candidates,
  );
  const booked = useBookedConfirmation(selectedId || undefined);
  const confirmation = selected ? booked : undefined;
  const { show } = useToast();
  const bookedHidden = booked !== undefined && (loaded.isError || list.query.isError);

  useEffect(() => {
    if (bookedHidden && booked) show({ message: booked, tone: 'success' });
  }, [bookedHidden, booked, show]);

  useEffect(() => {
    if (selectedId && !listed && loaded.isError) setSelectedId('', { replace: true });
  }, [selectedId, listed, loaded.isError, setSelectedId]);

  useEffect(() => {
    if (valid.tipo !== tipo || valid.status !== status) {
      setParams({ tipo: valid.tipo, status: valid.status }, { replace: true });
    }
  }, [valid.tipo, valid.status, tipo, status, setParams]);

  return (
    <>
      <PageHeader
        title={t('page.title')}
        subtitle={t('page.subtitle')}
        action={
          <ButtonLink to={BOOK_URL} className="max-lg:hidden">
            <LuPlus aria-hidden />
            {t('page.book')}
          </ButtonLink>
        }
      />
      <div className="sm:border-border flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap sm:border-b">
        <Tabs<TabValue>
          id={TABS_ID}
          label={t('page.tabsLabel')}
          variant="line"
          items={TABS.map(({ value, scope }) => ({
            value,
            label: t(`page.tabs.${scope}.label`),
            count: counts ? counts[scope] : '–',
          }))}
          value={list.tab.value}
          onValueChange={list.selectTab}
          className="min-w-0 flex-1 max-sm:basis-full sm:shadow-none"
        />
        <BookingsFilter scope={list.tab.scope} filters={valid} onApply={applyFilters} />
      </div>
      <TabPanel
        tabsId={TABS_ID}
        value={list.tab.value}
        className="mt-4 grid items-start gap-5 focus-visible:outline-none lg:grid-cols-[minmax(0,1fr)_360px]"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <PagedResults<PatientBooking>
            bare
            listLabel={t('page.listLabel')}
            list={list}
            viewKey={`${list.tab.value}|${valid.tipo}|${valid.status}`}
            found={found}
            resultsRef={results}
            empty={
              <Card as="section" variant="plain" aria-label={t('page.listLabel')}>
                <Swap state={filtered ? 'filtered' : 'empty'}>
                  {filtered ? (
                    <EmptyState
                      icon={<LuFilterX />}
                      title={t('page.filteredEmptyTitle')}
                      description={t('page.filteredEmptyDescription')}
                      action={
                        <Button variant="secondary" onClick={clearFilters}>
                          {t('page.clearFilters')}
                        </Button>
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={<LuCalendarX />}
                      title={t(`page.tabs.${list.tab.scope}.emptyTitle`)}
                      description={t(`page.tabs.${list.tab.scope}.emptyDescription`)}
                      action={<ButtonLink to={BOOK_URL}>{t('page.book')}</ButtonLink>}
                    />
                  )}
                </Swap>
              </Card>
            }
          >
            {(items) => (
              <AnimatedList
                appear={false}
                items={monthRows(items)}
                getKey={(row) => row.key}
                className="divide-border divide-y"
                renderItem={({ booking, month }) =>
                  booking ? (
                    <BookingRow
                      booking={booking}
                      selected={desktop && booking.id === selected?.id}
                      onSelect={() => select(booking)}
                      opensDialog={!desktop}
                    />
                  ) : (
                    <p className={rowGroupHeader}>{month}</p>
                  )
                }
              />
            )}
          </PagedResults>
        </div>
        <DetailPane
          desktop={desktop}
          label={t('page.detailsLabel')}
          open={selected !== undefined}
          paneKey={selected?.id}
          className="mt-8"
          onClose={closeSheet}
        >
          {({ sheet, onClose }) =>
            selected && (
              <BookingDetail
                booking={selected}
                titleId={detailId}
                onCancel={setCancelling}
                onRate={setRating}
                confirmation={confirmation}
                {...(sheet && { onClose, tips: true })}
              />
            )
          }
        </DetailPane>
      </TabPanel>
      <CancelDialog booking={cancelling} onClose={() => setCancelling(null)} fallbackFocus={results} />
      <RatingSheet booking={rating} onClose={() => setRating(null)} fallbackFocus={results} />
    </>
  );
}
