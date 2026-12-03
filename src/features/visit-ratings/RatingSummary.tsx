import { useTranslation } from 'react-i18next';
import { LuStar } from 'react-icons/lu';
import { DetailSection } from '@components/bookings/DetailSection';
import { Button, Reveal, StatusChip } from '@components/ui';
import { quote } from '@components/ui/styles';
import type { PatientBooking } from '@lib/api/models';
import { formatLongDay } from '@lib/date';
import { Stars } from './StarRating';

function GivenRating({ rating }: { rating: NonNullable<PatientBooking['rating']> }) {
  const { t } = useTranslation('ratings');
  return (
    <DetailSection icon={<LuStar />} title={t('detail.title')} aside={<Stars score={rating.score} />}>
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
      {rating.comment && <p className={quote}>{rating.comment}</p>}
    </DetailSection>
  );
}

function RatePrompt({ booking, onRate }: { booking: PatientBooking; onRate: () => void }) {
  const { t } = useTranslation('ratings');
  return (
    <DetailSection icon={<LuStar />} title={t('card.title')}>
      <p className="text-text-secondary text-[0.8125rem]">
        {booking.rateUntil
          ? t('detail.until', { date: formatLongDay(booking.rateUntil) })
          : t('detail.prompt')}
      </p>
      <Button
        variant="secondary"
        icon={<LuStar />}
        onClick={onRate}
        aria-haspopup="dialog"
        className="self-start"
      >
        {t('detail.rate')}
      </Button>
    </DetailSection>
  );
}

export function RatingSummary({
  booking,
  onRate,
}: {
  booking: PatientBooking;
  onRate?: (() => void) | undefined;
}) {
  return (
    <>
      <Reveal value={booking.rating} className="[--reveal-gap:--spacing(4.5)]">
        {(rating) => <GivenRating rating={rating} />}
      </Reveal>
      <Reveal value={booking.canRate && onRate ? booking : null} className="[--reveal-gap:--spacing(4.5)]">
        {(ratable) => <RatePrompt booking={ratable} onRate={() => onRate?.()} />}
      </Reveal>
    </>
  );
}
