import { Outlet, useLocation } from 'react-router';
import { AnnouncementBanner } from '@components/announcements/AnnouncementBanner';
import { areas, currentPage } from '@constants/areas';
import { usePresence } from '@hooks/usePresence';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { revealOnMount } from '@lib/reveal-tree';
import { BottomNav } from './BottomNav';
import { MainContent, SkipLink } from './MainContent';
import { NavProgress } from './NavProgress';
import { PageHold } from './PageHold';
import { RoleSurface } from './RoleSurface';
import { useAreaRole } from './route-handle';
import { Sidebar } from './Sidebar';
import { Masthead, TopBar } from './TopBars';
import { useNavItems } from './useNavItems';

const revealChrome = revealOnMount('[data-shell]');
const revealPage = revealOnMount();

export function RoleLayout() {
  const area = areas[useAreaRole()];
  const { pathname } = useLocation();
  const { menu, account, tabs, fab } = useNavItems(area);
  const page = currentPage(area, pathname);
  const flow = page?.flow === true;
  const dock = usePresence(!flow, MOTION_MS.sheetExit);
  return (
    <RoleSurface role={area.role} className="flex">
      <div ref={revealChrome} className="contents">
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
            <div
              key={page?.path ?? pathname}
              ref={revealPage}
              data-shell
              className="motion-safe:animate-page-in"
            >
              <PageHold>
                <Outlet />
              </PageHold>
            </div>
          </MainContent>
        </div>
        {dock.mounted && <BottomNav tabs={tabs} fab={fab} leaving={dock.leaving} />}
      </div>
    </RoleSurface>
  );
}
