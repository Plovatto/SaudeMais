import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarHeart, LuFlaskConical } from 'react-icons/lu';
import { AnimatedList, CardFooter, ListRow, Pagination, Reveal, SectionCard } from '@components/ui';
import { pill, tile } from '@components/ui/styles';
import { examRequestUrl, followUpUrl } from '@constants/care-plan';
import { cx } from '@lib/cx';
import { formatCivilDate, formatDate, todayInSaoPaulo } from '@lib/date';
import { carePlanQuery, type CarePlan } from './patient-home-api';

const PAGE_SIZE = 10;

interface CareItem {
  key: string;
  to: string;
  icon: typeof LuFlaskConical;
  title: string;
  meta: string;
  action: string;
  overdue: boolean;
}

function careItems(plan: CarePlan, t: TFunction<'visitRecord'>): CareItem[] {
  const today = todayInSaoPaulo();
  const withNote = (text: string, note: string | null) => (note ? `${text} · ${note}` : text);
  return [
    ...plan.followUps.map((item) => {
      const overdue = item.dueOn < today;
      const due = formatDate(item.dueOn);
      return {
        key: `follow-up-${item.id}`,
        to: followUpUrl(item.id, item.doctor.id, item.specialty.id),
        icon: LuCalendarHeart,
        title: `${t('pending.followUp')} · ${item.specialty.name}`,
        meta: withNote(
          `${overdue ? t('pending.overdue', { date: due }) : t('pending.due', { date: due })} · ${item.doctor.fullName}`,
          item.note,
        ),
        action: t('pending.bookFollowUp'),
        overdue,
      };
    }),
    ...plan.examRequests.map((item) => ({
      key: `exam-${item.id}`,
      to: examRequestUrl(item.id, item.examType.id),
      icon: LuFlaskConical,
      title: item.examType.name,
      meta: withNote(
        t('pending.requestedBy', {
          doctor: item.doctor.fullName,
          date: formatCivilDate(item.requestedAt, { year: false }),
        }),
        item.note,
      ),
      action: t('pending.bookExam'),
      overdue: false,
    })),
  ];
}

function CareList({ items }: { items: CareItem[] }) {
  const { t } = useTranslation('visitRecord');
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  return (
    <SectionCard title={t('pending.title')} flush>
      <AnimatedList
        items={shown}
        getKey={(item) => item.key}
        className="divide-border divide-y"
        renderItem={(item) => (
          <ListRow
            to={item.to}
            leading={
              <span aria-hidden className={tile}>
                <item.icon />
              </span>
            }
            title={item.title}
            meta={item.meta}
            trailing={
              <span
                className={cx(
                  pill.base,
                  'hidden items-center px-2.5 text-xs font-semibold sm:inline-flex',
                  item.overdue ? pill.selected : pill.idle,
                )}
              >
                {item.action}
              </span>
            }
          />
        )}
      />
      {pages > 1 && (
        <CardFooter>
          <Pagination
            page={current}
            totalPages={pages}
            onPageChange={setPage}
            label={t('pending.pagination')}
          />
        </CardFooter>
      )}
    </SectionCard>
  );
}

export function PendingCare({ className }: { className: string }) {
  const { t } = useTranslation('visitRecord');
  const { data } = useQuery(carePlanQuery);
  const items = useMemo(() => (data ? careItems(data, t) : []), [data, t]);
  return (
    <Reveal value={items.length > 0 ? items : null} className={className}>
      {(shown) => <CareList items={shown} />}
    </Reveal>
  );
}
