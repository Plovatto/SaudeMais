import { useId, useState } from 'react';
import { TabPanel, Tabs } from '@components/ui';
import { shownTabs, type DetailTab } from './detail-tabs';

interface DetailTabsProps<T extends string> {
  label: string;
  tabs: readonly DetailTab<T>[];
  resetKey: string;
}

export function DetailTabs<T extends string>({ label, tabs: all, resetKey }: DetailTabsProps<T>) {
  const tabsId = useId();
  const [chosen, setChosen] = useState<{ key: string; value: T } | null>(null);
  const tabs = shownTabs(all);
  const [first] = tabs;
  if (!first) return null;
  if (tabs.length === 1) return first.content;
  const current = (chosen?.key === resetKey && tabs.find((tab) => tab.value === chosen.value)) || first;
  return (
    <>
      <Tabs
        id={tabsId}
        label={label}
        variant="line"
        items={tabs.map(({ value, label: tabLabel }) => ({ value, label: tabLabel }))}
        value={current.value}
        onValueChange={(value) => setChosen({ key: resetKey, value })}
      />
      <TabPanel tabsId={tabsId} value={current.value} className="-mt-1 focus-visible:outline-offset-4">
        {current.content}
      </TabPanel>
    </>
  );
}
