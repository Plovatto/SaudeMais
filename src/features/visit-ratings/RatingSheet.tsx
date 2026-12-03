import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { BookingSummary } from '@components/bookings/BookingSummary';
import {
  Button,
  CheckChips,
  Drawer,
  DrawerBody,
  DrawerFooter,
  FormAlert,
  stagger,
  SuccessCheck,
  Swap,
  Textarea,
} from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { ApiError } from '@lib/api/api-error';
import type { PatientBooking } from '@lib/api/models';
import { cx } from '@lib/cx';
import { refreshPatientBookings } from '@lib/refresh-patient-bookings';
import { FREE_TEXT_MAX } from '@lib/validation/text';
import { RATING_TAGS, rateVisit } from './rating-api';
import { ratingSchema, type RatingValues } from './rating-schemas';
import { StarRating } from './StarRating';

const FIELDS = ['score', 'tags', 'comment'] as const;

function Thanks({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('ratings');
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);
  return (
    <>
      <DrawerBody>
        <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
          <SuccessCheck label={t('sheet.thanks')} />
          <p className={cx('text-text text-lg font-semibold tracking-[-0.01em]', stagger(1))}>
            {t('sheet.thanks')}
          </p>
          <p className={cx('text-text-secondary max-w-80 text-sm', stagger(2))}>{t('sheet.thanksText')}</p>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <Button ref={closeRef} variant="secondary" onClick={onClose}>
          {t('sheet.done')}
        </Button>
      </DrawerFooter>
    </>
  );
}

function RatingForm({ booking, onClose }: { booking: PatientBooking; onClose: () => void }) {
  const { t } = useTranslation(['ratings', 'common']);
  const queryClient = useQueryClient();
  const [rated, setRated] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<RatingValues>({
    resolver: zodResolver(ratingSchema),
    defaultValues: { tags: [], comment: '' },
  });
  const refresh = () => refreshPatientBookings(queryClient);
  const { alert, run } = useFormSubmit({ getErrors, setError, trigger }, FIELDS, (error) => {
    if (error instanceof ApiError && error.status === 409) void refresh();
    return false;
  });
  const onSubmit = handleSubmit(({ score, tags, comment }) =>
    run(async () => {
      await rateVisit(booking.id, { score, tags, ...(comment && { comment }) });
      setRated(true);
      void refresh();
    }),
  );

  return (
    <Swap state={rated ? 'done' : 'form'}>
      {rated ? (
        <Thanks onClose={onClose} />
      ) : (
        <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-1 flex-col">
          <DrawerBody>
            <BookingSummary booking={booking} />
            <Controller
              control={control}
              name="score"
              render={({ field }) => (
                <StarRating
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.score?.message}
                />
              )}
            />
            <div className="flex flex-col gap-5 pt-1">
              <Controller
                control={control}
                name="tags"
                render={({ field }) => (
                  <CheckChips
                    ref={field.ref}
                    legend={t('tags.legend')}
                    options={RATING_TAGS.map((tag) => ({ value: tag, label: t(`tags.${tag}`) }))}
                    values={field.value}
                    onValuesChange={field.onChange}
                    error={errors.tags?.message}
                  />
                )}
              />
              <Textarea
                label={t('sheet.comment')}
                labelNote={t('sheet.commentNote')}
                placeholder={t('sheet.commentPlaceholder')}
                hint={t('sheet.commentHint')}
                maxLength={FREE_TEXT_MAX}
                error={errors.comment?.message}
                {...register('comment')}
              />
            </div>
            {alert && <FormAlert>{alert}</FormAlert>}
          </DrawerBody>
          <DrawerFooter>
            <Button variant="secondary" onClick={onClose}>
              {t('common:actions.cancel')}
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {t('sheet.submit')}
            </Button>
          </DrawerFooter>
        </form>
      )}
    </Swap>
  );
}

export interface RatingSheetProps {
  booking: PatientBooking | null;
  onClose: () => void;
  fallbackFocus?: RefObject<HTMLElement | null>;
}

export function RatingSheet({ booking, onClose, fallbackFocus }: RatingSheetProps) {
  const { t } = useTranslation('ratings');
  return (
    <Drawer open={booking !== null} onClose={onClose} title={t('sheet.title')} fallbackFocus={fallbackFocus}>
      {booking && <RatingForm key={booking.id} booking={booking} onClose={onClose} />}
    </Drawer>
  );
}
