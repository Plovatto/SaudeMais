import { lazy, Suspense, ViewTransition } from 'react';
import { Outlet } from 'react-router';
import { AnnouncementBanner } from '@components/announcements/AnnouncementBanner';
import { env } from '@config/env';
import { areas, currentPage } from '@constants/areas';
import { useCanonicalPathname } from '@hooks/useCanonicalPathname';
import { usePresence } from '@hooks/usePresence';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { BottomNav } from './BottomNav';
import { DockMenu } from './DockMenu';
import { MainContent, SkipLink } from './MainContent';
import { NavProgress } from './NavProgress';
import { PageHold } from './PageHold';
import { PageShell } from './PageShell';
import { RoleSurface } from './RoleSurface';
import { useAreaRole } from './route-handle';
import { Sidebar } from './Sidebar';
import { Masthead, TopBar } from './TopBars';
import { useNavDirection } from './useNavDirection';
import { useNavItems } from './useNavItems';

const AssistantWidget = lazy(async () => ({
  default: (await import('@features/assistant')).AssistantWidget,
}));

export function RoleLayout() {
  const area = areas[useAreaRole()];
  const pathname = useCanonicalPathname();
  const { menu, account, tabs, fab } = useNavItems(area);
  const page = currentPage(area, pathname);
  const flow = page?.flow === true;
  const pageKey = page ? `${area.base}/${page.path}` : pathname;
  useNavDirection(page, pageKey);
  const dock = usePresence(!flow, MOTION_MS.slowExit);
  return (
    <RoleSurface role={area.role} className="flex">
      <SkipLink />
      <NavProgress />
      <Sidebar area={area} menu={menu} account={account} />
      <div className="relative isolate min-w-0 flex-1">
        <Masthead />
        <TopBar area={area} />
        <MainContent
          className={cx(
            'max-w-[1200px] px-4 pt-4 max-lg:ps-[max(1rem,env(safe-area-inset-left))] max-lg:pe-[max(1rem,env(safe-area-inset-right))] lg:px-8 lg:pt-2 lg:pb-14 print:max-w-none print:px-0',
            flow
              ? 'pb-[calc(14rem+env(safe-area-inset-bottom))]'
              : 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]',
          )}
        >
          <AnnouncementBanner role={area.role} />
          <ViewTransition key={pageKey} enter="page" exit="page" default="none">
            <PageShell>
              <PageHold>
                <Outlet />
              </PageHold>
            </PageShell>
          </ViewTransition>
        </MainContent>
      </div>
      {dock.mounted && (
        <BottomNav
          tabs={tabs}
          fab={fab}
          menu={<DockMenu area={area} menu={menu} account={account} />}
          leaving={dock.leaving}
        />
      )}
      {env.assistant && (
        <Suspense fallback={null}>
          <AssistantWidget role={area.role} flow={flow} />
        </Suspense>
      )}
    </RoleSurface>
  );
}
