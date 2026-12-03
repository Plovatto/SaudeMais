import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarHeart, LuFlaskConical } from 'react-icons/lu';
import {
  AnimatedList,
  CardFooter,
  ListPlaceholder,
  ListRow,
  Pagination,
  SectionCard,
  Swap,
} from '@components/ui';
import { CARD_FOOTER_HEIGHT, tile } from '@components/ui/styles';
import { examRequestUrl, followUpUrl } from '@constants/care-plan';
import { HOME_ROWS } from '@constants/preview';
import { formatCivilDate, formatDate, todayInSaoPaulo } from '@lib/date';
import { carePlanQuery, type CarePlan } from './patient-home-api';

interface CareItem {
  key: string;
  to: string;
  icon: typeof LuFlaskConical;
  title: string;
  meta: string;
  action: string;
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
    })),
  ];
}

const CARE_ROW_HEIGHT = 89;

function CareList({ items }: { items: CareItem[] | undefined }) {
  const { t } = useTranslation('visitRecord');
  const [page, setPage] = useState(1);
  const size = HOME_ROWS.patient.care;
  const all = items ?? [];
  const pages = Math.max(1, Math.ceil(all.length / size));
  const current = Math.min(page, pages);
  const shown = all.slice((current - 1) * size, current * size);
  return (
    <SectionCard
      title={t('pending.title')}
      flush
      floor={size * CARE_ROW_HEIGHT + CARD_FOOTER_HEIGHT}
      aria-busy={items === undefined}
    >
      <Swap state={shown.length > 0 ? 'list' : items ? 'empty' : 'loading'}>
        {shown.length > 0 ? (
          <AnimatedList
            cascade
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
                  <span className="text-role-text hidden text-[0.8125rem] font-semibold whitespace-nowrap sm:inline">
                    {item.action}
                  </span>
                }
              />
            )}
          />
        ) : (
          <ListPlaceholder
            pending={items === undefined}
            message={t('pending.empty')}
            icon={<LuCalendarHeart />}
          />
        )}
      </Swap>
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

export function PendingCare() {
  const { t } = useTranslation('visitRecord');
  const { data } = useQuery(carePlanQuery);
  const items = useMemo(() => (data ? careItems(data, t) : undefined), [data, t]);
  return <CareList items={items} />;
}
