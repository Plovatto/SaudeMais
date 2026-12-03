import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuStar } from 'react-icons/lu';
import { BookingRow } from '@components/bookings/BookingRow';
import { AnimatedList, ListPlaceholder, SectionCard, StatusChip, Swap } from '@components/ui';
import { HOME_ROWS } from '@constants/preview';
import type { PatientBooking } from '@lib/api/models';
import { RatingSheet } from './RatingSheet';

const RATING_ROW_HEIGHT = 116;

export function PendingRatings({ items }: { items: PatientBooking[] | undefined }) {
  const { t } = useTranslation('ratings');
  const [rating, setRating] = useState<PatientBooking | null>(null);
  return (
    <>
      <SectionCard
        title={t('card.title')}
        description={t('card.description')}
        flush
        floor={HOME_ROWS.patient.ratings * RATING_ROW_HEIGHT}
        aria-busy={items === undefined}
      >
        <Swap state={items?.length ? 'list' : items ? 'empty' : 'loading'}>
          {items?.length ? (
            <AnimatedList
              items={items}
              getKey={(booking) => booking.id}
              appear={false}
              className="divide-border divide-y"
              renderItem={(booking) => (
                <BookingRow
                  booking={booking}
                  onSelect={() => setRating(booking)}
                  opensDialog
                  trailing={
                    <StatusChip tone="warning" icon={<LuStar />} className="shrink-0">
                      {t('card.rate')}
                    </StatusChip>
                  }
                />
              )}
            />
          ) : (
            <ListPlaceholder pending={items === undefined} message={t('card.empty')} icon={<LuStar />} />
          )}
        </Swap>
      </SectionCard>
      <RatingSheet booking={rating} onClose={() => setRating(null)} />
    </>
  );
}
