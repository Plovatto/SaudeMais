import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Swap, TabPanel, Tabs, tabOrder } from '@components/ui';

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
  attempt?: number | undefined;
}

export function FormTabs({ id, label, tabs, initial, listClassName, attempt = 0 }: FormTabsProps) {
  const [current, setCurrent] = useState(initial ?? tabs[0]?.value ?? '');
  const invalidKey = tabs
    .filter((tab) => tab.invalid)
    .map((tab) => tab.value)
    .join('|');
  const [seen, setSeen] = useState({ invalidKey, attempt });
  const [focusToken, setFocusToken] = useState(0);
  const panels = useRef<HTMLDivElement>(null);
  if (seen.invalidKey !== invalidKey || seen.attempt !== attempt) {
    setSeen({ invalidKey, attempt });
    const firstInvalid = tabs.find((tab) => tab.invalid);
    if (firstInvalid) {
      if (!tabs.find((tab) => tab.value === current)?.invalid) setCurrent(firstInvalid.value);
      setFocusToken((token) => token + 1);
    }
  }
  useEffect(() => {
    if (focusToken === 0) return;
    panels.current
      ?.querySelector<HTMLElement>('div:not([hidden]) > [role=tabpanel] [aria-invalid="true"]')
      ?.focus();
  }, [focusToken]);
  return (
    <div data-cascade className="flex flex-col gap-5">
      <Tabs
        id={id}
        label={label}
        variant="line"
        className={listClassName}
        items={tabs.map(({ value, label: tabLabel }) => ({ value, label: tabLabel }))}
        value={current}
        onValueChange={setCurrent}
      />
      <div ref={panels} className="contents">
        <Swap state={current} direction={tabOrder(id)} sequential>
          {tabs.map((tab) => (
            <div key={tab.value} data-cascade hidden={tab.value !== current}>
              <TabPanel
                tabsId={id}
                value={tab.value}
                className="flex flex-col gap-5 focus-visible:outline-none"
              >
                {tab.content}
              </TabPanel>
            </div>
          ))}
        </Swap>
      </div>
    </div>
  );
}
