import { useTranslation } from 'react-i18next';
import { LuCalendarClock, LuFlaskConical } from 'react-icons/lu';
import { ClinicalListCard } from '@components/clinical-lists/ClinicalListCard';
import { ClinicalRow } from '@components/clinical-lists/ClinicalRows';
import { StatusChip } from '@components/ui';
import type { SoftTone } from '@components/ui/styles';
import { PREVIEW_ROWS } from '@constants/preview';
import { formatCivilDate, formatDate } from '@lib/date';
import type { ClinicalSummary } from '@components/clinical-lists/clinical-lookup-api';
import type { PendingExam, PendingFollowUp } from './clinical-api';

type PendingItem = { kind: 'exam'; item: PendingExam } | { kind: 'followUp'; item: PendingFollowUp };

const EXAM_TONE: Record<PendingExam['status'], SoftTone> = {
  requested: 'warning',
  scheduled: 'info',
  awaiting_result: 'accent',
};

function PendingRow({ pending }: { pending: PendingItem }) {
  const { t } = useTranslation('clinicalLists');
  if (pending.kind === 'exam') {
    const { item } = pending;
    return (
      <ClinicalRow
        icon={<LuFlaskConical />}
        tone="accent"
        title={item.examType.name}
        details={[
          t('pending.requested', { date: formatCivilDate(item.requestedAt), doctor: item.doctor.fullName }),
        ]}
        note={item.note}
        chips={
          <StatusChip tone={EXAM_TONE[item.status]}>{t(`pending.examStatus.${item.status}`)}</StatusChip>
        }
      />
    );
  }
  const { item } = pending;
  return (
    <ClinicalRow
      icon={<LuCalendarClock />}
      tone={item.overdue ? 'danger' : 'info'}
      title={t('pending.followUp', { specialty: item.specialty.name })}
      details={[t('pending.due', { date: formatDate(item.dueOn) }), item.doctor.fullName]}
      note={item.note}
      chips={
        <StatusChip tone={item.overdue ? 'danger' : 'neutral'}>
          {t(item.overdue ? 'pending.overdue' : 'pending.open')}
        </StatusChip>
      }
    />
  );
}

export function PendingCard({
  pending,
  className,
}: {
  pending: ClinicalSummary['pending'];
  className?: string;
}) {
  const { t } = useTranslation('clinicalLists');
  const items: PendingItem[] = [
    ...pending.followUps.filter((item) => item.overdue).map((item) => ({ kind: 'followUp' as const, item })),
    ...pending.examRequests.map((item) => ({ kind: 'exam' as const, item })),
    ...pending.followUps.filter((item) => !item.overdue).map((item) => ({ kind: 'followUp' as const, item })),
  ];
  return (
    <ClinicalListCard
      className={className}
      title={t('pending.title')}
      description={items.length > 0 ? t('pending.description', { count: items.length }) : undefined}
      items={items}
      keyOf={(pendingItem) => `${pendingItem.kind}-${pendingItem.item.id}`}
      renderItem={(pendingItem) => <PendingRow pending={pendingItem} />}
      empty={t('pending.empty')}
      pagesLabel={t('pending.pages')}
      pageSize={PREVIEW_ROWS}
    />
  );
}
