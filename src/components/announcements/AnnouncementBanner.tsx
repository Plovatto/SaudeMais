import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { CloseButton, IconButton, Reveal, useToast } from '@components/ui';
import type { Role } from '@constants/areas';
import { useScrolledPast } from '@hooks/useScrolledPast';
import {
  dismissAnnouncement,
  fetchVisibleAnnouncements,
  type VisibleAnnouncement,
} from '@lib/api/announcements-api';
import { focusMain } from '@lib/focus';
import { errorMessage } from '@lib/messages/errors';
import { cascade } from '@lib/cascade';
import { MOTION_MS } from '@lib/motion';
import { queryKeys } from '@lib/query-keys';
import { AnnouncementCard } from './AnnouncementCard';
import { ANNOUNCEMENT_SEVERITIES, type AnnouncementSeverity } from './announcement-display';

const RANK: Record<AnnouncementSeverity, number> = { critical: 0, warning: 1, info: 2 };

const pagerButton = 'size-8 lg:size-8 [&_svg]:size-4';

type Direction = -1 | 0 | 1;

interface PagerProps {
  index: number;
  total: number;
  onChange: (index: number, direction: Direction) => void;
}

function Pager({ index, total, onChange }: PagerProps) {
  const { t } = useTranslation('announcements');
  return (
    <div className="motion-safe:animate-fade flex items-center">
      <IconButton
        label={t('banner.previous')}
        icon={<LuChevronLeft />}
        onClick={() => onChange((index - 1 + total) % total, -1)}
        className={pagerButton}
      />
      <span className="text-text-muted min-w-10 text-center text-xs font-semibold tabular-nums">
        {t('banner.position', { index: index + 1, total })}
      </span>
      <IconButton
        label={t('banner.next')}
        icon={<LuChevronRight />}
        onClick={() => onChange((index + 1) % total, 1)}
        className={pagerButton}
      />
    </div>
  );
}

type VisibleList = Awaited<ReturnType<typeof fetchVisibleAnnouncements>>;

function useDismissAnnouncement(role: Role) {
  const queryClient = useQueryClient();
  const { show } = useToast();
  const queryKey = queryKeys.announcements.visible(role);
  return useMutation({
    mutationFn: dismissAnnouncement,
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<VisibleList>(queryKey);
      if (previous)
        queryClient.setQueryData<VisibleList>(queryKey, {
          ...previous,
          items: previous.items.filter((item) => item.id !== id),
        });
      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      show({ message: errorMessage(error), tone: 'danger' });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}

function CascadeIn({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => (ref.current ? cascade(ref.current, { start: MOTION_MS.fast }) : undefined), []);
  return (
    <div ref={ref} data-cascade>
      {children}
    </div>
  );
}

export function AnnouncementBanner({ role }: { role: Role }) {
  const { t } = useTranslation('announcements');
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<Direction>(0);
  const query = useQuery({
    queryKey: queryKeys.announcements.visible(role),
    queryFn: ({ signal }) => fetchVisibleAnnouncements(role, signal),
  });
  const dismissal = useDismissAnnouncement(role);
  const visible = [...(query.data?.items ?? [])].sort((a, b) => RANK[a.severity] - RANK[b.severity]);
  const current = Math.min(index, visible.length - 1);
  const latest: VisibleAnnouncement | undefined = visible[current];
  const bannerRef = useRef<HTMLElement>(null);
  const scrolledPast = useScrolledPast(bannerRef, latest !== undefined);
  const spoken =
    latest && `${ANNOUNCEMENT_SEVERITIES[latest.severity].label}: ${latest.title}. ${latest.body}`;
  const critical = latest?.severity === 'critical';
  const live = (
    <>
      <div data-announcements role="alert" aria-atomic="true" className="sr-only">
        {critical && spoken}
      </div>
      <div data-announcements role="status" aria-atomic="true" className="sr-only">
        {!critical && spoken}
      </div>
    </>
  );
  const dismiss = (id: string) => {
    setDirection(1);
    dismissal.mutate(id);
    if (visible.length === 1) focusMain();
  };
  const page = (next: number, towards: Direction) => {
    setDirection(towards);
    setIndex(next);
  };

  return (
    <>
      {live}
      <Reveal value={latest} className="in-[main:has([data-page-column])]:max-w-page print:hidden">
        {(announcement) => (
          <section
            ref={bannerRef}
            data-vt={scrolledPast ? 'banner' : undefined}
            aria-label={t('banner.label')}
            className="pb-4 lg:pb-5"
          >
            <CascadeIn>
              <AnnouncementCard
                announcement={announcement}
                direction={direction}
                footer={
                  visible.length > 1 && <Pager index={current} total={visible.length} onChange={page} />
                }
                action={
                  <CloseButton
                    label={t('banner.dismiss', { title: announcement.title })}
                    onClick={() => dismiss(announcement.id)}
                  />
                }
              />
            </CascadeIn>
          </section>
        )}
      </Reveal>
    </>
  );
}
