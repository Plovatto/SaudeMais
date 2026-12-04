import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarOff, LuPlus } from 'react-icons/lu';
import { DateTile } from '@components/bookings/DateTile';
import {
  AnimatedList,
  Button,
  CardFooter,
  CloseButton,
  ConfirmDialog,
  EmptyState,
  ListSkeleton,
  Pagination,
  QueryError,
  SectionCard,
  SettingRow,
  Swap,
  useToast,
} from '@components/ui';
import { sectionPad } from '@components/ui/styles';
import { usePagedItems } from '@hooks/usePageParam';
import { ApiError } from '@lib/api/api-error';
import { formatLongDay, middayOf } from '@lib/date';
import { errorMessage } from '@lib/messages/errors';
import { SIDE_PAGE_SIZE, sideListFloor } from './side-list';
import { timeOffApi, timeOffQuery, type ScheduleWarning, type TimeOff } from './schedule-api';
import { WarningAlert } from './WarningAlert';

interface TimeOffCardProps {
  warnings: readonly ScheduleWarning[];
  addRef: RefObject<HTMLButtonElement | null>;
  onAdd: () => void;
  onRemoved: (date: string) => void;
}

const PAGE_PARAM = 'folgas';

const dayOf = (date: string) => formatLongDay(middayOf(date));

const isClientError = (error: unknown) =>
  error instanceof ApiError && error.status >= 400 && error.status < 500;

export function TimeOffCard({ warnings, addRef, onAdd, onRemoved }: TimeOffCardProps) {
  const { t } = useTranslation('doctorSchedule');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const list = useQuery(timeOffQuery);
  const { page, setPage, lastPage, shown } = usePagedItems(list.data, PAGE_PARAM, SIDE_PAGE_SIZE);
  const [pending, setPending] = useState<TimeOff | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: timeOffQuery.queryKey });
  const removal = useMutation({
    mutationFn: timeOffApi.remove,
    onSuccess: async (_result, date) => {
      await refresh();
      onRemoved(date);
      show({ message: t('timeOff.removed'), tone: 'success' });
    },
    onError: async (error) => {
      show({ message: errorMessage(error, { PAST_DATE: t('timeOff.pastDate') }), tone: 'danger' });
      if (isClientError(error)) await refresh();
    },
    onSettled: () => setPending(null),
  });

  return (
    <SectionCard
      title={t('timeOff.title')}
      description={t('timeOff.description')}
      flush
      floor={sideListFloor(list.data)}
      action={
        <Button
          ref={addRef}
          variant="secondary"
          size="sm"
          icon={<LuPlus />}
          aria-label={t('timeOff.addLabel')}
          onClick={onAdd}
        >
          {t('timeOff.add')}
        </Button>
      }
    >
      <WarningAlert
        warnings={warnings}
        summary={(count) => t('warnings.timeOff', { count })}
        className={sectionPad}
      />
      <Swap
        state={
          list.isError && !shown
            ? 'error'
            : shown && shown.length > 0
              ? `list:${page}`
              : list.isPending
                ? 'loading'
                : 'empty'
        }
      >
        {list.isError && !shown ? (
          <QueryError error={list.error} onRetry={() => void list.refetch()} padded />
        ) : shown && shown.length > 0 ? (
          <AnimatedList
            key={page}
            aria-label={t('timeOff.listLabel')}
            className="divide-border divide-y"
            items={shown}
            getKey={(item) => item.date}
            renderItem={(item) => {
              const day = dayOf(item.date);
              return (
                <SettingRow
                  className="gap-3.5 px-4 py-3 lg:px-5"
                  leading={<DateTile startsAt={middayOf(item.date)} />}
                  title={day}
                  meta={item.reason ?? t('timeOff.noReason')}
                  trailing={
                    <CloseButton
                      label={
                        item.reason
                          ? t('timeOff.removeWithReason', { day, reason: item.reason })
                          : t('timeOff.remove', { day })
                      }
                      onClick={() => setPending(item)}
                    />
                  }
                />
              );
            }}
          />
        ) : list.isPending ? (
          <ListSkeleton />
        ) : (
          <EmptyState
            icon={<LuCalendarOff />}
            title={t('timeOff.empty')}
            description={t('timeOff.emptyHint')}
            className="my-auto py-8"
          />
        )}
      </Swap>
      {lastPage > 1 && (
        <CardFooter>
          <Pagination label={t('timeOff.pages')} page={page} totalPages={lastPage} onPageChange={setPage} />
        </CardFooter>
      )}
      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={
          pending
            ? t('timeOff.unblockDay', { day: formatLongDay(middayOf(pending.date), { inline: true }) })
            : t('timeOff.unblockFallback')
        }
        description={t('timeOff.unblockDescription')}
        confirmLabel={t('timeOff.unblock')}
        loading={removal.isPending}
        fallbackFocus={addRef}
        onConfirm={() => pending && removal.mutate(pending.date)}
      />
    </SectionCard>
  );
}
