import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuStar } from 'react-icons/lu';
import { BookingRow } from '@components/bookings/BookingRow';
import { AnimatedList, Reveal, SectionCard, StatusChip } from '@components/ui';
import type { PatientBooking } from '@lib/api/models';
import { RatingSheet } from './RatingSheet';

export function PendingRatings({ items }: { items: PatientBooking[] | undefined }) {
  const { t } = useTranslation('ratings');
  const [rating, setRating] = useState<PatientBooking | null>(null);
  return (
    <>
      <Reveal
        value={items?.length ? items : null}
        className="[--reveal-gap:--spacing(4)] lg:[--reveal-gap:--spacing(5)]"
      >
        {(pending) => (
          <SectionCard title={t('card.title')} description={t('card.description')} flush>
            <AnimatedList
              items={pending}
              getKey={(booking) => booking.id}
              appear={false}
              className="divide-border divide-y"
              renderItem={(booking) => (
                <BookingRow
                  booking={booking}
                  onSelect={() => setRating(booking)}
                  opensDialog
                  trailing={
                    <StatusChip
                      tone="warning"
                      icon={<LuStar className="-translate-y-px" />}
                      className="shrink-0"
                    >
                      {t('card.rate')}
                    </StatusChip>
                  }
                />
              )}
            />
          </SectionCard>
        )}
      </Reveal>
      <RatingSheet booking={rating} onClose={() => setRating(null)} />
    </>
  );
}
