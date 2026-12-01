import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CLOSURE_KIND_DISPLAY, closurePeriod } from '@components/closures/closure-display';
import { AnimatedList, CardFooter, Pagination, Reveal, SectionCard, SettingRow } from '@components/ui';
import { softTones, tile } from '@components/ui/styles';
import { PREVIEW_ROWS } from '@constants/preview';
import { usePagedItems } from '@hooks/usePageParam';
import { cx } from '@lib/cx';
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
  const { page, setPage, lastPage, shown } = usePagedItems(closures.data, PAGE_PARAM, PREVIEW_ROWS);
  return (
    <Reveal value={shown && shown.length > 0 ? shown : null}>
      {(items) => (
        <SectionCard title={t('doctor.title')} description={t('doctor.description')} flush>
          <AnimatedList
            key={page}
            aria-label={t('doctor.listLabel')}
            className="divide-border divide-y"
            items={items}
            getKey={(closure) =>
              `${closure.startsOn}-${closure.endsOn}-${closure.kind}-${closure.reason}-${String(closure.allUnits)}`
            }
            renderItem={(closure) => <ClosureRow closure={closure} />}
          />
          {lastPage > 1 && (
            <CardFooter>
              <Pagination
                label={t('doctor.pages')}
                page={page}
                totalPages={lastPage}
                onPageChange={setPage}
              />
            </CardFooter>
          )}
        </SectionCard>
      )}
    </Reveal>
  );
}
