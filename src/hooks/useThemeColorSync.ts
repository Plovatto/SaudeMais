import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { syncThemeColor, watchThemeColorInputs } from '@lib/theme-color';
import { DESKTOP_QUERY, useMediaQuery } from './useMediaQuery';
import { useTheme } from './useTheme';

export function useThemeColorSync(brand: boolean): void {
  const theme = useTheme();
  const { pathname } = useLocation();
  const desktop = useMediaQuery(DESKTOP_QUERY);

  useEffect(() => {
    const sync = () => syncThemeColor({ brand, desktop });
    sync();
    return watchThemeColorInputs(sync);
  }, [brand, desktop, theme, pathname]);
}
