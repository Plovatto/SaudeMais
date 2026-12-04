import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuFileText, LuMapPin, LuStethoscope, LuUserRound } from 'react-icons/lu';
import { BookingForm, fieldGrid, WhenCard } from '@components/booking-form/BookingForm';
import { FoldReveal } from '@components/booking-form/FoldReveal';
import { whenItem } from '@components/booking-form/when';
import { toBody } from '@components/booking-form/slot-schema';
import { useBookingForm } from '@components/booking-form/useBookingForm';
import {
  Avatar,
  Dropdown,
  FormAlert,
  InfoList,
  QueryError,
  Reveal as Presence,
  SectionCard,
} from '@components/ui';
import { CARE_PARAMS } from '@constants/care-plan';
import { VISIT_TYPES, visitTypeHints, visitTypeLabels } from '@constants/visit-types';
import { useActiveSpecialties } from '@hooks/useActiveCatalog';
import { SEARCH_DELAY_MS, useDebouncedValue } from '@hooks/useDebouncedValue';
import { useQueryParams } from '@hooks/useSearchParam';
import { whenText } from '@lib/date';
import { specialtyNames } from '@lib/specialty-names';
import { queryKeys } from '@lib/query-keys';
import { bookingApi, type Appointment } from './booking-api';
import { bookingSchema, emptyBooking } from './booking-schema';
import { DoctorPicker, type Doctor } from './DoctorPicker';

const FIELDS = ['doctorId', 'specialtyId', 'visitType', 'startsAt', 'notes'] as const;

const fieldByCode = {
  SPECIALTY_MISMATCH: 'specialtyId',
  SELF_BOOKING: 'doctorId',
} as const;

const visitOptions = (followUpAllowed: boolean, seenBefore: boolean) =>
  VISIT_TYPES.filter(
    (value) => (followUpAllowed || value !== 'follow_up') && !(seenBefore && value === 'first_visit'),
  ).map((value) => ({
    value,
    label: visitTypeLabels[value],
    hint: visitTypeHints[value],
  }));

export function AppointmentForm({ onBooked }: { onBooked: (appointment: Appointment) => void }) {
  const { t } = useTranslation(['booking', 'common', 'visitRecord']);
  const queryClient = useQueryClient();
  const [params] = useQueryParams();
  const followUpId = params.get(CARE_PARAMS.followUp) ?? '';
  const followUpSpecialty = params.get(CARE_PARAMS.specialty) ?? '';
  const form = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: followUpId
      ? {
          ...emptyBooking,
          doctorId: params.get(CARE_PARAMS.doctor) ?? '',
          specialtyId: followUpSpecialty,
          visitType: 'follow_up',
        }
      : emptyBooking,
  });
  const { control, setValue, clearErrors } = form;
  const [doctorId, specialtyId, visitType] = useWatch({
    control,
    name: ['doctorId', 'specialtyId', 'visitType'],
  });
  const [search, setSearch] = useState('');
  const settledSearch = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const specialties = useActiveSpecialties();
  const doctors = useQuery({
    queryKey: queryKeys.booking.doctors(specialtyId, settledSearch),
    queryFn: ({ signal }) => bookingApi.doctors(specialtyId, settledSearch, signal),
    placeholderData: keepPreviousData,
  });
  const booking = useBookingForm(form, {
    fields: FIELDS,
    availability: {
      queryKey: queryKeys.booking.availability(doctorId),
      load: (signal, page) => bookingApi.availability(doctorId, page, signal),
      enabled: doctorId !== '',
    },
    fieldByCode,
    messages: { NOT_FOUND: t('appointment.doctorGone') },
    onNotFound: () => void queryClient.invalidateQueries({ queryKey: queryKeys.booking.doctorLists }),
    book: (values) =>
      bookingApi.book({
        ...toBody(values),
        ...(followUpId && values.specialtyId === followUpSpecialty && { followUpId }),
      }),
    onBooked,
  });
  const [chosen, setChosen] = useState<Doctor | null>(null);
  const listed =
    doctors.data?.items.find((item) => item.id === doctorId) ??
    (chosen?.id === doctorId ? chosen : undefined);
  const prefilled = useQuery({
    queryKey: queryKeys.booking.doctor(doctorId),
    queryFn: ({ signal }) => bookingApi.doctor(doctorId, signal),
    enabled: doctorId !== '' && !listed && doctors.isSuccess,
  });
  const doctor = listed ?? prefilled.data ?? undefined;
  const linkedFollowUp = followUpId !== '' && specialtyId === followUpSpecialty;
  const followUpAllowed = linkedFollowUp || doctor?.seenBefore === true;
  const followUpRefused = !linkedFollowUp && (doctorId === '' || doctor?.seenBefore === false);
  const seenBefore = doctor?.seenBefore === true;
  useEffect(() => {
    if ((visitType === 'follow_up' && followUpRefused) || (visitType === 'first_visit' && seenBefore))
      setValue('visitType', '');
  }, [visitType, followUpRefused, seenBefore, setValue]);
  const specialty = specialties.data?.find((item) => item.id === specialtyId);
  const catalogError = specialties.error ?? doctors.error;
  const pickDoctor = (next: Doctor) => {
    setChosen(next);
    setValue('doctorId', next.id);
    if (!next.specialties.some((item) => item.id === specialtyId))
      setValue('specialtyId', next.specialties[0]?.id ?? '');
    clearErrors(['doctorId', 'specialtyId']);
    booking.clearDay();
  };
  const visitLabel = visitType ? visitTypeLabels[visitType as keyof typeof visitTypeLabels] : null;

  return (
    <BookingForm
      label={t('appointment.formLabel')}
      heading={{ title: t('appointment.title'), subtitle: t('appointment.subtitle') }}
      booking={booking}
      notesPlaceholder={t('appointment.notesPlaceholder')}
      submitLabel={t('appointment.submit')}
      shortLabel={t('appointment.submitShort')}
      summary={{
        title: t('appointment.summary.title'),
        line: booking.startsAt ? whenText(booking.startsAt) : null,
        sub:
          [doctor?.fullName, visitLabel].filter(Boolean).join(' · ') || t('appointment.summary.chooseDoctor'),
        note: t('appointment.summary.note'),
        details: (
          <InfoList
            items={[
              {
                key: 'care',
                icon: <LuStethoscope />,
                label: t('appointment.summary.care'),
                value:
                  [specialty?.name ?? doctor?.specialty.name, visitLabel].filter(Boolean).join(' · ') || '—',
                changeKey: `${specialtyId}|${visitType}`,
              },
              {
                key: 'doctor',
                icon: doctor ? <Avatar name={doctor.fullName} seed={doctor.id} square /> : <LuUserRound />,
                boxed: !doctor,
                label: t('appointment.summary.doctor'),
                value: doctor?.fullName ?? '—',
                changeKey: doctorId,
                hint: doctor && specialtyNames(doctor.specialties),
              },
              {
                key: 'unit',
                icon: <LuMapPin />,
                label: t('common:fields.unit'),
                value: doctor?.unit.name ?? '—',
                changeKey: doctor?.unit.name ?? '',
                hint: doctor?.unit.address,
              },
              whenItem(booking.startsAt),
            ]}
          />
        ),
      }}
    >
      <Presence value={catalogError} className="[--reveal-gap:--spacing(4)] lg:[--reveal-gap:--spacing(5)]">
        {(error) => (
          <QueryError
            error={error}
            onRetry={() => {
              void specialties.refetch();
              void doctors.refetch();
            }}
          />
        )}
      </Presence>
      <SectionCard title={t('appointment.care.title')}>
        <Presence value={linkedFollowUp && visitType === 'follow_up'} className="[--reveal-gap:--spacing(4)]">
          {() => (
            <FormAlert tone="info" role="note">
              {t('visitRecord:linked.followUp')}
            </FormAlert>
          )}
        </Presence>
        <div className={fieldGrid}>
          <Controller
            control={control}
            name="specialtyId"
            render={({ field, fieldState }) => (
              <Dropdown
                ref={field.ref}
                label={t('appointment.care.specialty')}
                placeholder={t('appointment.care.specialtyPlaceholder')}
                icon={<LuStethoscope />}
                disabled={!specialties.data}
                options={(specialties.data ?? []).map((item) => ({
                  value: item.id,
                  label: item.name,
                  hint: t('appointment.care.duration', { count: item.appointmentDurationMin }),
                }))}
                value={field.value}
                error={fieldState.error?.message}
                onChange={(next) => {
                  field.onChange(next);
                  if (doctor && !doctor.specialties.some((item) => item.id === next)) {
                    setValue('doctorId', '');
                    booking.clearDay();
                  }
                }}
              />
            )}
          />
          <Controller
            control={control}
            name="visitType"
            render={({ field, fieldState }) => (
              <Dropdown
                ref={field.ref}
                label={t('appointment.care.visitType')}
                placeholder={t('appointment.care.visitTypePlaceholder')}
                icon={<LuFileText />}
                options={visitOptions(followUpAllowed, seenBefore)}
                value={field.value}
                error={fieldState.error?.message}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </SectionCard>
      <Controller
        control={control}
        name="doctorId"
        render={({ field, fieldState }) => (
          <DoctorPicker
            doctors={doctors.data?.items}
            total={doctors.data?.total}
            value={field.value}
            onPick={pickDoctor}
            search={search}
            searched={settledSearch}
            onSearch={setSearch}
            error={fieldState.error?.message}
            focusRef={field.ref}
          />
        )}
      />
      <FoldReveal show={doctorId !== ''} className="flex flex-col gap-4 lg:gap-5">
        <WhenCard booking={booking} emptyNote={t('appointment.noSlots')} />
      </FoldReveal>
    </BookingForm>
  );
}
