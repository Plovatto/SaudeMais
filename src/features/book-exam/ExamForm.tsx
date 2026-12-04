import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useEffect, useEffectEvent } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { LuClock, LuFlaskConical, LuMapPin } from 'react-icons/lu';
import { BookingForm, fieldGrid, WhenCard } from '@components/booking-form/BookingForm';
import { FoldReveal } from '@components/booking-form/FoldReveal';
import { whenItem } from '@components/booking-form/when';
import { toBody } from '@components/booking-form/slot-schema';
import { useBookingForm } from '@components/booking-form/useBookingForm';
import { Dropdown, FormAlert, InfoList, QueryError, Reveal as Presence, SectionCard } from '@components/ui';
import { CARE_PARAMS } from '@constants/care-plan';
import { useActiveExamTypes, useActiveUnits } from '@hooks/useActiveCatalog';
import { useQueryParams } from '@hooks/useSearchParam';
import { whenText } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { examApi, type ExamBooking } from './exam-api';
import { emptyExam, examSchema } from './exam-schema';
import { noPreparation } from './preparation';

const FIELDS = ['examTypeId', 'unitId', 'startsAt', 'notes'] as const;

function unitsPlaceholder(
  t: TFunction<'booking'>,
  examTypeId: string,
  units: ReturnType<typeof useActiveUnits>,
) {
  if (!examTypeId) return t('exam.fields.unitFirst');
  if (units.isPending) return t('exam.fields.unitLoading');
  return units.data?.length === 0 ? t('exam.fields.unitNone') : t('exam.fields.unitPlaceholder');
}

export function ExamForm({ onBooked }: { onBooked: (exam: ExamBooking) => void }) {
  const { t } = useTranslation(['booking', 'common', 'visitRecord']);
  const queryClient = useQueryClient();
  const [params] = useQueryParams();
  const examRequestId = params.get(CARE_PARAMS.examRequest) ?? '';
  const requestedType = params.get(CARE_PARAMS.examType) ?? '';
  const form = useForm({
    resolver: zodResolver(examSchema),
    defaultValues: { ...emptyExam, examTypeId: requestedType },
  });
  const { control, getValues, setValue } = form;
  const [examTypeId, unitId] = useWatch({ control, name: ['examTypeId', 'unitId'] });
  const examTypes = useActiveExamTypes();
  const units = useActiveUnits(examTypeId);
  const booking = useBookingForm(form, {
    fields: FIELDS,
    availability: {
      queryKey: queryKeys.booking.examAvailability(unitId, examTypeId),
      load: (signal, page) => examApi.availability(unitId, examTypeId, page, signal),
      enabled: unitId !== '' && examTypeId !== '',
    },
    messages: { NOT_FOUND: t('exam.examGone') },
    onNotFound: () =>
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalog.activeUnitsFor(examTypeId) }),
    book: (values) =>
      examApi.book({
        ...toBody(values),
        ...(examRequestId && values.examTypeId === requestedType && { examRequestId }),
      }),
    onBooked,
  });
  const dropGoneUnit = useEffectEvent((available: { id: string }[]) => {
    const chosen = getValues('unitId');
    if (!chosen || available.some((item) => item.id === chosen)) return;
    setValue('unitId', '');
    booking.clearDay();
    booking.setFieldError('unitId', 'booking:exam.unitGone');
  });

  useEffect(() => {
    if (units.data) dropGoneUnit(units.data);
  }, [units.data]);

  const examType = examTypes.data?.find((item) => item.id === examTypeId);
  const unit = units.data?.find((item) => item.id === unitId);
  const catalogError = examTypes.error ?? units.error;
  const kind = examType?.kind === 'imaging' ? t('exam.summary.imaging') : t('exam.summary.lab');

  return (
    <BookingForm
      label={t('exam.formLabel')}
      heading={{ title: t('exam.title'), subtitle: t('exam.subtitle') }}
      booking={booking}
      notesPlaceholder={t('exam.notesPlaceholder')}
      submitLabel={t('exam.submit')}
      shortLabel={t('exam.submitShort')}
      summary={{
        title: t('exam.summary.title'),
        line: booking.startsAt ? whenText(booking.startsAt) : null,
        sub: [examType?.name, unit?.name].filter(Boolean).join(' · ') || t('exam.summary.chooseExam'),
        note: t('exam.summary.note'),
        details: (
          <InfoList
            items={[
              {
                key: 'exam',
                icon: <LuFlaskConical />,
                label: examType ? kind : t('exam.summary.exam'),
                value: examType?.name ?? '—',
                changeKey: examType?.id ?? '',
                hint: examType && (examType.preparationNotes ?? noPreparation()),
              },
              {
                key: 'unit',
                icon: <LuMapPin />,
                label: t('common:fields.unit'),
                value: unit?.name ?? '—',
                changeKey: unit?.name ?? '',
                hint: unit?.address,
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
              void examTypes.refetch();
              if (examTypeId) void units.refetch();
            }}
          />
        )}
      </Presence>
      <SectionCard title={t('exam.fields.title')}>
        <Presence
          value={examRequestId && examTypeId === requestedType}
          className="[--reveal-gap:--spacing(4)]"
        >
          {() => (
            <FormAlert tone="info" role="note">
              {t('visitRecord:linked.exam')}
            </FormAlert>
          )}
        </Presence>
        <div className={fieldGrid}>
          <Controller
            control={control}
            name="examTypeId"
            render={({ field, fieldState }) => (
              <Dropdown
                ref={field.ref}
                label={t('exam.fields.exam')}
                placeholder={t('exam.fields.examPlaceholder')}
                icon={<LuFlaskConical />}
                disabled={!examTypes.data}
                options={(examTypes.data ?? []).map((item) => ({
                  value: item.id,
                  label: item.name,
                  hint: item.preparationNotes ?? noPreparation(),
                }))}
                value={field.value}
                error={fieldState.error?.message}
                onChange={(next) => {
                  field.onChange(next);
                  setValue('unitId', '');
                  booking.clearDay();
                }}
              />
            )}
          />
          <Controller
            control={control}
            name="unitId"
            render={({ field, fieldState }) => (
              <Dropdown
                ref={field.ref}
                label={t('exam.fields.unit')}
                placeholder={unitsPlaceholder(t, examTypeId, units)}
                icon={<LuMapPin />}
                disabled={!examTypeId || !units.data?.length}
                options={(units.data ?? []).map((item) => ({
                  value: item.id,
                  label: item.name,
                  hint: item.address,
                }))}
                value={field.value}
                error={fieldState.error?.message}
                onChange={(next) => {
                  field.onChange(next);
                  booking.clearDay();
                }}
              />
            )}
          />
        </div>
        <Presence value={examType} className="[--reveal-gap:--spacing(4)]">
          {(type) => (
            <FormAlert tone="info" role="note" icon={<LuClock />}>
              <span className="font-normal">
                <Trans
                  t={t}
                  i18nKey="exam.preparationAlert"
                  values={{ preparation: type.preparationNotes ?? t('preparation.noneInline') }}
                  components={{ strong: <strong className="font-semibold" /> }}
                />
              </span>
            </FormAlert>
          )}
        </Presence>
      </SectionCard>
      <FoldReveal show={examTypeId !== '' && unitId !== ''} className="flex flex-col gap-4 lg:gap-5">
        <WhenCard booking={booking} emptyNote={t('exam.noSlots')} />
      </FoldReveal>
    </BookingForm>
  );
}
