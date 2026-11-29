import { useTranslation } from 'react-i18next';
import { LuStar } from 'react-icons/lu';
import { Button, Reveal, StatusChip } from '@components/ui';
import { overline } from '@components/ui/styles';
import type { PatientBooking } from '@lib/api/models';
import { formatLongDay } from '@lib/date';
import { Stars } from './StarRating';

function GivenRating({ rating }: { rating: NonNullable<PatientBooking['rating']> }) {
  const { t } = useTranslation('ratings');
  return (
    <section
      aria-label={t('detail.title')}
      className="border-border flex flex-col gap-2.5 border-t pt-[18px]"
    >
      <p className={overline}>{t('detail.title')}</p>
      <Stars score={rating.score} />
      {rating.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {rating.tags.map((tag) => (
            <li key={tag}>
              <StatusChip tone="neutral" dot={false}>
                {t(`tags.${tag}`)}
              </StatusChip>
            </li>
          ))}
        </ul>
      )}
      {rating.comment && (
        <p className="text-text-secondary text-sm break-words whitespace-pre-line">{rating.comment}</p>
      )}
    </section>
  );
}

function RatePrompt({ booking, onRate }: { booking: PatientBooking; onRate: () => void }) {
  const { t } = useTranslation('ratings');
  return (
    <section
      aria-label={t('card.title')}
      className="border-border bg-surface-muted rounded-tile flex flex-col gap-3 border p-4"
    >
      <div className="flex flex-col gap-0.5">
        <p className="text-text text-[0.9375rem] font-semibold">{t('card.title')}</p>
        <p className="text-text-secondary text-[0.8125rem]">
          {booking.rateUntil
            ? t('detail.until', { date: formatLongDay(booking.rateUntil) })
            : t('detail.prompt')}
        </p>
      </div>
      <Button
        variant="secondary"
        icon={<LuStar />}
        onClick={onRate}
        aria-haspopup="dialog"
        className="self-start"
      >
        {t('detail.rate')}
      </Button>
    </section>
  );
}

export function RatingSummary({
  booking,
  onRate,
}: {
  booking: PatientBooking;
  onRate?: (() => void) | undefined;
}) {
  const prompt = booking.canRate && onRate ? onRate : null;
  return (
    <>
      <Reveal value={booking.rating} className="[--reveal-gap:--spacing(4.5)]">
        {(rating) => <GivenRating rating={rating} />}
      </Reveal>
      <Reveal value={prompt} className="[--reveal-gap:--spacing(4.5)]">
        {(rate) => <RatePrompt booking={booking} onRate={rate} />}
      </Reveal>
    </>
  );
}
