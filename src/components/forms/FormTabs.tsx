import { useState, type ReactNode } from 'react';
import { TabPanel, Tabs } from '@components/ui';

export interface FormTab {
  value: string;
  label: string;
  content: ReactNode;
  invalid?: boolean;
}

export interface FormTabsProps {
  id: string;
  label: string;
  tabs: readonly FormTab[];
  initial?: string | undefined;
  listClassName?: string | undefined;
}

export function FormTabs({ id, label, tabs, initial, listClassName }: FormTabsProps) {
  const [current, setCurrent] = useState(initial ?? tabs[0]?.value ?? '');
  const invalidKey = tabs
    .filter((tab) => tab.invalid)
    .map((tab) => tab.value)
    .join('|');
  const [seenInvalid, setSeenInvalid] = useState(invalidKey);
  if (seenInvalid !== invalidKey) {
    setSeenInvalid(invalidKey);
    const firstInvalid = tabs.find((tab) => tab.invalid);
    if (firstInvalid && !tabs.find((tab) => tab.value === current)?.invalid) setCurrent(firstInvalid.value);
  }
  return (
    <div className="flex flex-col gap-5">
      <Tabs
        id={id}
        label={label}
        variant="line"
        className={listClassName}
        items={tabs.map(({ value, label: tabLabel }) => ({ value, label: tabLabel }))}
        value={current}
        onValueChange={setCurrent}
      />
      {tabs.map((tab) => (
        <div key={tab.value} hidden={tab.value !== current}>
          <TabPanel tabsId={id} value={tab.value} className="flex flex-col gap-5 focus-visible:outline-none">
            {tab.content}
          </TabPanel>
        </div>
      ))}
    </div>
  );
}
