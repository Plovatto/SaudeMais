export const PANEL = '@container/panel';

export const PANEL_GRID = 'grid items-start gap-4 lg:gap-5 @min-[54rem]/panel:grid-cols-12';

export const panelSpan = {
  wide: '@min-[54rem]/panel:col-span-8',
  side: '@min-[54rem]/panel:col-span-4',
  half: '@min-[54rem]/panel:col-span-6',
  full: '@min-[54rem]/panel:col-span-12',
} as const;
