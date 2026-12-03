import { Outlet } from 'react-router';
import { DEFAULT_ROLE } from '@constants/areas';
import { MainContent, SkipLink } from './MainContent';
import { NavProgress } from './NavProgress';
import { RoleSurface } from './RoleSurface';
import { useRouteHandle } from './route-handle';
import { InstallAppButton } from './InstallAppButton';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeToggle } from './ThemeToggle';

export function PublicLayout() {
  const { surface } = useRouteHandle();
  return (
    <RoleSurface role={DEFAULT_ROLE}>
      <SkipLink />
      <NavProgress />
      {surface === 'landing' ? (
        <Outlet />
      ) : surface === 'brand' ? (
        <MainContent className="min-h-dvh">
          <Outlet />
        </MainContent>
      ) : (
        <>
          <div className="flex justify-end gap-1 p-2">
            <InstallAppButton />
            <LanguageSwitch />
            <ThemeToggle />
          </div>
          <MainContent className="max-w-[520px] px-4 pb-10">
            <Outlet />
          </MainContent>
        </>
      )}
    </RoleSurface>
  );
}
