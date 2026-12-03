import type { ReactNode } from 'react';

export interface DetailTab<T extends string> {
  value: T;
  label: string;
  content: ReactNode;
  available?: boolean;
}

export const shownTabs = <T extends string>(tabs: readonly DetailTab<T>[]) =>
  tabs.filter((tab) => tab.available !== false);
