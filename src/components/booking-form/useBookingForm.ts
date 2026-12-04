import {
  useInfiniteQuery,
  useQueryClient,
  type DefaultError,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWatch, type FieldValues, type Path, type UseFormReturn } from 'react-hook-form';
import { useFormSubmit, type SetLocalError } from '@hooks/useFormSubmit';
import { useToday } from '@hooks/useToday';
import { ApiError } from '@lib/api/api-error';
import type { FieldAliases } from '@lib/form-errors';
import { errorCodeKey, type MessageOverrides } from '@lib/messages/errors';
import { refreshPatientBookings } from '@lib/refresh-patient-bookings';
import {
  firstWindowPage,
  horizonEnd,
  loadedThrough,
  nextWindowPage,
  type AvailableDay,
  type WindowPage,
} from './availability';

type SlotValues = { date: string; startsAt: string; notes: string };

const STALE_SLOT_CODES = new Set(['SLOT_TAKEN', 'NO_CAPACITY', 'OUTSIDE_AVAILABILITY', 'UNIT_CLOSED']);

const SLOT_CODES = new Set([...STALE_SLOT_CODES, 'PATIENT_CONFLICT']);

const SLOT_GONE = 'errors:codes.SLOT_TAKEN';

const asSlotError = <T extends FieldValues>(setLocalError: SetLocalError<T>) =>
  setLocalError as unknown as SetLocalError<SlotValues>;

interface BookingFormOptions<TIn extends FieldValues, TOut, R> {
  fields: readonly Path<TIn>[];
  availability: {
    queryKey: QueryKey;
    load: (signal: AbortSignal, page: WindowPage) => Promise<AvailableDay[]>;
    enabled: boolean;
  };
  fieldByCode?: Partial<Record<string, Path<TIn>>>;
  fieldAliases?: FieldAliases<TIn>;
  messages: MessageOverrides;
  onNotFound: () => void;
  book: (values: TOut) => Promise<R>;
  onBooked: (result: R) => void;
}

export function useBookingForm<TIn extends SlotValues, TOut, R>(
  form: UseFormReturn<TIn, unknown, TOut>,
  {
    fields,
    availability: source,
    fieldByCode = {},
    fieldAliases,
    messages,
    onNotFound,
    book,
    onBooked,
  }: BookingFormOptions<TIn, TOut, R>,
) {
  const { t } = useTranslation('booking');
  const queryClient = useQueryClient();
  const today = useToday();
  const [missing, setMissing] = useState(false);
  const slotForm = form as unknown as UseFormReturn<SlotValues>;
  const { control, register, getValues, setValue, clearErrors, formState } = slotForm;
  const [date, startsAt] = useWatch({ control, name: ['date', 'startsAt'] });
  const availability = useInfiniteQuery<
    AvailableDay[],
    DefaultError,
    InfiniteData<AvailableDay[], WindowPage>,
    QueryKey,
    WindowPage
  >({
    queryKey: [...source.queryKey, today],
    queryFn: ({ signal, pageParam }) => source.load(signal, pageParam),
    initialPageParam: firstWindowPage(today),
    getNextPageParam: (_last, pages, lastParam) => nextWindowPage(lastParam.start, pages.length),
    enabled: source.enabled,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const loaded = useMemo(() => availability.data?.pages.flat(), [availability.data]);
  const days = source.enabled ? (loaded ?? []) : [];
  const sourceKey = JSON.stringify(source.queryKey);
  const [want, setWant] = useState({ key: '', until: '' });
  const wanted = want.key === sourceKey ? want.until : '';
  const start = availability.data?.pageParams[0]?.start;
  const through = start ? loadedThrough(start, availability.data?.pages.length ?? 0) : '';
  const { hasNextPage, isFetching, isFetchingNextPage, isError, fetchNextPage } = availability;
  const searching = source.enabled && loaded?.length === 0 && hasNextPage && !isError;
  const reset = () => queryClient.resetQueries({ queryKey: source.queryKey });
  const slots = days.find((day) => day.date === date)?.slots ?? [];
  const { errors, isSubmitting } = formState;

  useEffect(() => {
    if (!through || (wanted <= through && !searching) || !hasNextPage || isFetching) return;
    void fetchNextPage().then((result) => {
      if (result.isFetchNextPageError) setWant({ key: '', until: '' });
    });
  }, [wanted, through, searching, hasNextPage, isFetching, fetchNextPage]);

  const notFound = useEffectEvent(onNotFound);

  useEffect(() => {
    if (availability.error instanceof ApiError && availability.error.code === 'NOT_FOUND') notFound();
  }, [availability.error]);

  const clearSlot = () => setValue('startsAt', '');
  const clearDay = () => {
    setValue('date', '');
    clearSlot();
  };
  const pickDate = (value: string) => {
    setValue('date', value);
    clearErrors('date');
    if (
      !days.find((day) => day.date === value)?.slots.some((slot) => slot.startsAt === getValues('startsAt'))
    ) {
      clearSlot();
    }
  };
  const pickSlot = (value: string) => {
    setValue('startsAt', value);
    clearErrors('startsAt');
  };

  const { alert, run, setLocalError } = useFormSubmit(
    form,
    fields,
    (error, setFieldError) => {
      if (!(error instanceof ApiError)) return false;
      if (error.code === 'NOT_FOUND') onNotFound();
      const key = errorCodeKey(error.code);
      if (!key) return false;
      if (SLOT_CODES.has(error.code)) {
        if (STALE_SLOT_CODES.has(error.code)) {
          clearSlot();
          void reset();
        }
        asSlotError(setFieldError)('startsAt', key, { shouldFocus: true });
        return true;
      }
      const field = fieldByCode[error.code];
      if (!field) return false;
      setFieldError(field, key, { shouldFocus: true });
      return true;
    },
    messages,
    fieldAliases,
  );
  const setSlotError = asSlotError(setLocalError);

  useEffect(() => {
    if (!loaded) return;
    const current = getValues();
    const day = loaded.find((item) => item.date === current.date);
    if (current.date && !day) {
      setValue('date', '');
      setValue('startsAt', '');
      clearErrors('startsAt');
      setSlotError('date', SLOT_GONE, { shouldFocus: true });
    } else if (current.startsAt && !day?.slots.some((slot) => slot.startsAt === current.startsAt)) {
      setValue('startsAt', '');
      setSlotError('startsAt', SLOT_GONE, { shouldFocus: true });
    }
  }, [loaded, getValues, setValue, setSlotError, clearErrors]);

  const onSubmit = form.handleSubmit(
    (values) => {
      setMissing(false);
      return run(async () => {
        const result = await book(values);
        void refreshPatientBookings(queryClient);
        form.reset();
        onBooked(result);
      });
    },
    () => setMissing(true),
  );

  const showMissing = missing && Object.keys(errors).some((key) => key !== 'notes');
  const field = (name: keyof SlotValues) => ({ error: errors[name]?.message, ...register(name) });

  return {
    date,
    startsAt,
    pickDate,
    pickSlot,
    focusRef: (name: 'date' | 'startsAt') => register(name).ref,
    errors: { date: errors.date?.message, startsAt: errors.startsAt?.message },
    clearDay,
    setFieldError: setLocalError,
    onSubmit,
    field,
    submitting: isSubmitting,
    banner: alert ?? (showMissing ? t('shared.missing') : null),
    slots: {
      days,
      slots,
      loading: (isFetching || searching) && days.length === 0,
      loadingMore: isFetchingNextPage || (through !== '' && wanted > through && hasNextPage),
      failure: availability.error,
      retry: () => void (availability.isFetchNextPageError ? fetchNextPage() : reset()),
      empty: loaded?.length === 0 && !hasNextPage,
      reach: start ? horizonEnd(start) : undefined,
      sourceKey,
      showUntil: (until: string) => setWant({ key: sourceKey, until }),
      messages,
    },
  };
}

export type BookingFormState = ReturnType<typeof useBookingForm>;
