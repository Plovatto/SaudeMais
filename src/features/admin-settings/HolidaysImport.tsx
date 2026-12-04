import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AnimatedList,
  Button,
  Checkbox,
  Drawer,
  DrawerBody,
  DrawerFooter,
  FormAlert,
  ListSkeleton,
  QueryError,
  Segmented,
  StatusChip,
  Swap,
  useDialogTitleId,
  useToast,
} from '@components/ui';
import { useToday } from '@hooks/useToday';
import { formatDate } from '@lib/date';
import { errorMessage } from '@lib/messages/errors';
import { queryKeys } from '@lib/query-keys';
import { closureMessages } from './catalog-messages';
import { refreshAfterCancellations } from './closures-cache';
import { closuresApi, type Holiday } from './settings-api';

const isOpen = (holiday: Holiday) => !holiday.past && !holiday.registered;

const suggested = (holidays: readonly Holiday[]) =>
  holidays.filter((holiday) => isOpen(holiday) && !holiday.optional).map((holiday) => holiday.date);

function HolidayRow({
  holiday,
  checked,
  onToggle,
}: {
  holiday: Holiday;
  checked: boolean;
  onToggle: (checked: boolean) => void;
}) {
  const { t } = useTranslation('closures');
  const facts = [
    formatDate(holiday.date),
    holiday.optional && t('holidays.optional'),
    holiday.affectedBookings > 0 && t('holidays.affected', { count: holiday.affectedBookings }),
  ].filter(Boolean);
  const status = holiday.registered ? t('holidays.registered') : holiday.past ? t('holidays.past') : null;
  return (
    <div className="flex items-center gap-3 px-4 py-1.5">
      <Checkbox
        className="min-w-0 flex-1"
        label={
          <span className="flex min-w-0 flex-col py-1">
            <span className="text-text text-sm font-medium">{holiday.name}</span>
            <span className="text-text-muted text-xs tabular-nums">{facts.join(' · ')}</span>
          </span>
        }
        checked={checked || holiday.registered}
        disabled={!isOpen(holiday)}
        onChange={(event) => onToggle(event.target.checked)}
      />
      {status && <StatusChip tone={holiday.registered ? 'success' : 'neutral'}>{status}</StatusChip>}
    </div>
  );
}

function HolidaysPanel({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation(['closures', 'common']);
  const titleId = useDialogTitleId();
  const queryClient = useQueryClient();
  const { show } = useToast();
  const current = Number(useToday().slice(0, 4));
  const [year, setYear] = useState(current);
  const [picked, setPicked] = useState<Readonly<Record<number, readonly string[]>>>({});
  const holidays = useQuery({
    queryKey: queryKeys.catalog.holidays(year),
    queryFn: ({ signal }) => closuresApi.holidays(year, signal),
  });
  const items = holidays.data?.items ?? [];
  const importable = new Set(items.filter(isOpen).map((holiday) => holiday.date));
  const chosen = (picked[year] ?? suggested(items)).filter((date) => importable.has(date));
  const toggle = (date: string, checked: boolean) =>
    setPicked((all) => ({
      ...all,
      [year]: checked ? [...chosen, date] : chosen.filter((value) => value !== date),
    }));
  const importing = useMutation({
    mutationFn: () => closuresApi.importHolidays({ dates: [...chosen].sort(), cancelAffected: true }),
    onSuccess: async ({ cancelledBookings }) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.closures });
      if (cancelledBookings > 0) await refreshAfterCancellations(queryClient);
      show({
        message:
          cancelledBookings > 0
            ? t('holidays.importedCancelled', { count: cancelledBookings })
            : t('holidays.imported', { count: chosen.length }),
        tone: 'success',
      });
      onDone();
    },
  });
  const years = [current, current + 1].map((value) => ({ value: String(value), label: String(value) }));

  return (
    <section aria-labelledby={titleId} className="flex flex-1 flex-col">
      <DrawerBody>
        <Segmented
          label={t('holidays.yearLabel')}
          options={years}
          value={String(year)}
          onValueChange={(value) => setYear(Number(value))}
        />
        <p className="text-text-muted text-sm">{t('holidays.hint')}</p>
        <div className="border-border rounded-card overflow-hidden border">
          <Swap state={holidays.isError ? 'error' : holidays.data ? `ready-${year}` : 'loading'}>
            {holidays.isError ? (
              <QueryError
                padded
                error={holidays.error}
                messages={closureMessages}
                onRetry={() => void holidays.refetch()}
              />
            ) : holidays.data ? (
              <AnimatedList
                aria-label={t('holidays.listLabel', { year })}
                className="divide-border divide-y"
                items={items}
                getKey={(holiday) => holiday.date}
                renderItem={(holiday) => (
                  <HolidayRow
                    holiday={holiday}
                    checked={chosen.includes(holiday.date)}
                    onToggle={(checked) => toggle(holiday.date, checked)}
                  />
                )}
              />
            ) : (
              <div aria-busy>
                <span className="sr-only">{t('holidays.loading')}</span>
                <ListSkeleton />
              </div>
            )}
          </Swap>
        </div>
        {importing.isError && <FormAlert>{errorMessage(importing.error, closureMessages)}</FormAlert>}
      </DrawerBody>
      <DrawerFooter>
        <Button variant="secondary" disabled={importing.isPending} onClick={onDone}>
          {t('common:actions.cancel')}
        </Button>
        <Button
          loading={importing.isPending}
          disabled={chosen.length === 0}
          className="tabular-nums"
          onClick={() => importing.mutate()}
        >
          {chosen.length > 0 ? t('holidays.submit', { count: chosen.length }) : t('holidays.submitNone')}
        </Button>
      </DrawerFooter>
    </section>
  );
}

export function HolidaysImport({
  open,
  onClose,
  fallbackFocus,
}: {
  open: boolean;
  onClose: () => void;
  fallbackFocus: RefObject<HTMLElement | null>;
}) {
  const { t } = useTranslation('closures');
  return (
    <Drawer open={open} onClose={onClose} title={t('holidays.title')} fallbackFocus={fallbackFocus}>
      {open && <HolidaysPanel onDone={onClose} />}
    </Drawer>
  );
}
