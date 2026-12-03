import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CLOSURE_KIND_DISPLAY, closurePeriod } from '@components/closures/closure-display';
import { LuCalendarCheck } from 'react-icons/lu';
import {
  AnimatedList,
  CardFooter,
  EmptyState,
  ListSkeleton,
  Pagination,
  QueryError,
  SectionCard,
  SettingRow,
  Swap,
} from '@components/ui';
import { softTones, tile } from '@components/ui/styles';
import { usePagedItems } from '@hooks/usePageParam';
import { cx } from '@lib/cx';
import { SIDE_PAGE_SIZE, sideListFloor } from './side-list';
import { closuresQuery, type UnitClosure } from './schedule-api';

const PAGE_PARAM = 'fechamentos';

function ClosureRow({ closure }: { closure: UnitClosure }) {
  const { t } = useTranslation('closures');
  const kind = CLOSURE_KIND_DISPLAY[closure.kind];
  const facts = [
    kind.label,
    closurePeriod(closure.startsOn, closure.endsOn),
    closure.allUnits && t('allUnits'),
  ];
  return (
    <SettingRow
      className="gap-3.5 px-4 py-3 lg:px-5"
      leading={
        <span aria-hidden className={cx(tile, softTones[kind.tone])}>
          <kind.icon />
        </span>
      }
      title={closure.reason}
      titleClassName="break-words"
      meta={facts.filter(Boolean).join(' · ')}
      metaClassName="tabular-nums"
    />
  );
}

export function UnitClosuresCard() {
  const { t } = useTranslation('closures');
  const closures = useQuery(closuresQuery);
  const { page, setPage, lastPage, shown } = usePagedItems(closures.data, PAGE_PARAM, SIDE_PAGE_SIZE);
  return (
    <SectionCard
      title={t('doctor.title')}
      description={t('doctor.description')}
      flush
      floor={sideListFloor(closures.data)}
      aria-busy={closures.isPending}
    >
      <Swap
        state={
          closures.isError && !shown
            ? 'error'
            : shown && shown.length > 0
              ? `list:${page}`
              : shown
                ? 'empty'
                : 'loading'
        }
      >
        {closures.isError && !shown ? (
          <QueryError error={closures.error} onRetry={() => void closures.refetch()} padded />
        ) : shown && shown.length > 0 ? (
          <AnimatedList
            key={page}
            aria-label={t('doctor.listLabel')}
            className="divide-border divide-y"
            items={shown}
            getKey={(closure) =>
              `${closure.startsOn}-${closure.endsOn}-${closure.kind}-${closure.reason}-${String(closure.allUnits)}`
            }
            renderItem={(closure) => <ClosureRow closure={closure} />}
          />
        ) : shown ? (
          <EmptyState
            icon={<LuCalendarCheck />}
            title={t('doctor.empty')}
            description={t('doctor.emptyHint')}
            className="my-auto py-8"
          />
        ) : (
          <ListSkeleton />
        )}
      </Swap>
      {lastPage > 1 && (
        <CardFooter>
          <Pagination label={t('doctor.pages')} page={page} totalPages={lastPage} onPageChange={setPage} />
        </CardFooter>
      )}
    </SectionCard>
  );
}
