import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuArrowLeft, LuCalendarCheck } from 'react-icons/lu';
import { DateTile } from '@components/bookings/DateTile';
import { CLOSURE_KIND_OPTIONS, closurePeriod } from '@components/closures/closure-display';
import { FormShell } from '@components/forms/FormShell';
import {
  AnimatedList,
  Button,
  CheckChips,
  Checkbox,
  CountUp,
  DrawerBody,
  DrawerFooter,
  FormAlert,
  Input,
  RadioChips,
  Reveal,
  SettingRow,
  Swap,
  useDialogTitleId,
  useToast,
} from '@components/ui';
import { softTones, tile } from '@components/ui/styles';
import { useActiveUnits } from '@hooks/useActiveCatalog';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useToday } from '@hooks/useToday';
import { cx } from '@lib/cx';
import { formatTime } from '@lib/date';
import { formatList } from '@lib/intl';
import { errorMessage } from '@lib/messages/errors';
import { queryKeys } from '@lib/query-keys';
import { closureMessages } from './catalog-messages';
import { refreshAfterCancellations } from './closures-cache';
import { closuresApi, type AffectedBooking, type ClosureDraft, type ClosureImpact } from './settings-api';
import { closureSchema, type ClosureValues } from './settings-schemas';

const FIELDS = ['unitIds', 'startsOn', 'endsOn', 'kind', 'reason'] as const;

const SCOPES = ['all', 'some'] as const;

interface Review {
  values: ClosureValues;
  draft: ClosureDraft;
  impact: ClosureImpact;
  units: string;
}

const draftOf = ({ scope, unitIds, startsOn, endsOn }: ClosureValues): ClosureDraft => ({
  unitIds: scope === 'all' ? null : unitIds,
  startsOn,
  endsOn,
});

function AffectedRow({ booking }: { booking: AffectedBooking }) {
  const { t } = useTranslation('closures');
  const what =
    booking.kind === 'appointment'
      ? t('form.impact.appointment', { doctor: booking.doctorName ?? '' })
      : t('form.impact.exam', { exam: booking.examName ?? '' });
  return (
    <SettingRow
      className="gap-3.5 px-4 py-3"
      leading={<DateTile startsAt={booking.startsAt} />}
      title={booking.patientName}
      meta={`${what} · ${formatTime(booking.startsAt)} · ${booking.unit.name}`}
      metaClassName="tabular-nums"
    />
  );
}

function ImpactStep({ review, onBack, onDone }: { review: Review; onBack: () => void; onDone: () => void }) {
  const { t } = useTranslation(['closures', 'common']);
  const titleId = useDialogTitleId();
  const queryClient = useQueryClient();
  const { show } = useToast();
  const { impact, values, draft } = review;
  const [cancelAffected, setCancelAffected] = useState(true);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => summaryRef.current?.focus(), []);
  const create = useMutation({
    mutationFn: () =>
      closuresApi.create({ ...draft, kind: values.kind, reason: values.reason, cancelAffected }),
    onSuccess: async ({ cancelledBookings }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.closures });
      if (cancelledBookings > 0) await refreshAfterCancellations(queryClient);
      show({
        message:
          cancelledBookings > 0
            ? t('form.createdCancelled', { count: cancelledBookings })
            : t('form.created'),
        tone: 'success',
      });
      onDone();
    },
  });
  const more = impact.total - impact.items.length;
  return (
    <section aria-labelledby={titleId} className="flex flex-1 flex-col">
      <DrawerBody>
        <p ref={summaryRef} tabIndex={-1} className="text-text-muted text-sm focus:outline-none">
          {t('form.impact.summary', {
            units: review.units,
            period: closurePeriod(values.startsOn, values.endsOn),
          })}
        </p>
        <div aria-live="polite" className="flex items-center gap-3.5">
          {impact.total === 0 ? (
            <>
              <span aria-hidden className={cx(tile, softTones.success)}>
                <LuCalendarCheck />
              </span>
              <p className="text-text text-sm">{t('form.impact.none')}</p>
            </>
          ) : (
            <p className="text-text flex items-baseline gap-2">
              <span className="text-[2rem]/none font-semibold tracking-[-0.02em]">
                <CountUp value={impact.total} />
              </span>
              <span className="text-text-muted text-sm">
                {t('form.impact.count', { count: impact.total })}
              </span>
            </p>
          )}
        </div>
        {impact.items.length > 0 && (
          <div className="border-border rounded-card overflow-hidden border">
            <AnimatedList
              aria-label={t('form.impact.listLabel')}
              className="divide-border divide-y"
              items={impact.items}
              getKey={(booking) => booking.id}
              renderItem={(booking) => <AffectedRow booking={booking} />}
            />
          </div>
        )}
        {more > 0 && <p className="text-text-muted text-sm">{t('form.impact.more', { count: more })}</p>}
        {impact.total > 0 && (
          <div>
            <Checkbox
              label={t('form.impact.cancel')}
              checked={cancelAffected}
              onChange={(event) => setCancelAffected(event.target.checked)}
            />
            <Reveal value={cancelAffected ? null : t('form.impact.keepHint')}>
              {(hint) => <p className="text-text-muted text-sm">{hint}</p>}
            </Reveal>
          </div>
        )}
        {create.isError && <FormAlert>{errorMessage(create.error, closureMessages)}</FormAlert>}
      </DrawerBody>
      <DrawerFooter>
        <Button variant="secondary" icon={<LuArrowLeft />} disabled={create.isPending} onClick={onBack}>
          {t('form.back')}
        </Button>
        <Button loading={create.isPending} onClick={() => create.mutate()}>
          {t('form.confirm')}
        </Button>
      </DrawerFooter>
    </section>
  );
}

export function ClosureForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation(['closures', 'common']);
  const today = useToday();
  const units = useActiveUnits();
  const [review, setReview] = useState<Review | null>(null);
  const returning = useRef(false);
  const form = useForm<ClosureValues>({
    resolver: zodResolver(closureSchema),
    defaultValues: { scope: 'all', unitIds: [], startsOn: today, endsOn: today, kind: 'holiday', reason: '' },
  });
  const { alert, run } = useFormSubmit(form, FIELDS, undefined, closureMessages);
  const scope = useWatch({ control: form.control, name: 'scope' });
  const startsOn = useWatch({ control: form.control, name: 'startsOn' });
  useEffect(() => {
    if (review || !returning.current) return;
    returning.current = false;
    form.setFocus('startsOn');
  }, [review, form]);
  const { errors, isSubmitting } = form.formState;
  const unitOptions = (units.data ?? []).map((unit) => ({ value: unit.id, label: unit.name }));

  const unitsText = (values: ClosureValues) =>
    values.scope === 'all'
      ? t('allUnits')
      : formatList(
          unitOptions.filter((unit) => values.unitIds.includes(unit.value)).map((unit) => unit.label),
        );

  const onSubmit = form.handleSubmit((values) =>
    run(async () => {
      const draft = draftOf(values);
      const impact = await closuresApi.impact(draft, new AbortController().signal);
      setReview({ values, draft, impact, units: unitsText(values) });
    }),
  );

  return (
    <Swap state={review ? 'impact' : 'draft'}>
      {review ? (
        <ImpactStep
          review={review}
          onBack={() => {
            returning.current = true;
            setReview(null);
          }}
          onDone={onDone}
        />
      ) : (
        <FormShell
          onSubmit={onSubmit}
          alert={alert}
          submitting={isSubmitting}
          onCancel={onDone}
          submitLabel={t('form.review')}
        >
          <Controller
            control={form.control}
            name="scope"
            render={({ field }) => (
              <RadioChips
                legend={t('form.scopeLegend')}
                options={SCOPES.map((value) => ({ value, label: t(`form.scope.${value}`) }))}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
          <Reveal value={scope === 'some' ? 'units' : null}>
            {() => (
              <Controller
                control={form.control}
                name="unitIds"
                render={({ field, fieldState }) => (
                  <CheckChips
                    ref={field.ref}
                    legend={t('form.unitsLegend')}
                    options={unitOptions}
                    values={field.value}
                    onValuesChange={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
            )}
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              type="date"
              label={t('form.startsLabel')}
              min={today}
              error={errors.startsOn?.message}
              {...form.register('startsOn')}
            />
            <Input
              type="date"
              label={t('form.endsLabel')}
              hint={t('form.endsHint')}
              min={startsOn || today}
              error={errors.endsOn?.message}
              {...form.register('endsOn')}
            />
          </div>
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <RadioChips
                legend={t('form.kindLegend')}
                options={CLOSURE_KIND_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
          <Input
            label={t('form.reasonLabel')}
            placeholder={t('form.reasonPlaceholder')}
            hint={t('form.reasonHint')}
            autoComplete="off"
            maxLength={200}
            error={errors.reason?.message}
            {...form.register('reason')}
          />
        </FormShell>
      )}
    </Swap>
  );
}
