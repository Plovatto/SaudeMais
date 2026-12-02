import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { scrollFadeClass, useScrollFade } from '@hooks/useScrollFade';
import { cx } from '@lib/cx';
import { revealInRow } from '@lib/scroll-row';
import { rovingIndex } from '@lib/roving-index';
import { CountBadge } from './CountBadge';
import { pill } from './styles';
import { Swap } from './Swap';
import { TileButton } from './TileButton';

const TAB_ROLE = 'tab';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: ReactNode;
}

export interface TabsProps<T extends string> {
  id: string;
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
  variant?: 'pill' | 'tile' | 'line' | 'chip';
  className?: string | undefined;
}

const listLayout: Record<NonNullable<TabsProps<string>['variant']>, string> = {
  pill: 'gap-3',
  tile: 'gap-3',
  line: 'gap-6 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--border)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
  chip: '-mx-1 gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden',
};

const safe = (value: string) => encodeURIComponent(value).replace(/%/g, '_');
const tabId = (id: string, value: string) => `${id}-tab-${safe(value)}`;
const panelId = (id: string, value: string) => `${id}-panel-${safe(value)}`;

const INDICATOR_WIDTH = 32;

interface IndicatorBox {
  left: number;
  top: number;
  width: number;
  height: number;
  animate: boolean;
}

const sameBox = (a: IndicatorBox, b: Omit<IndicatorBox, 'animate'>) =>
  a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;

function useIndicator(listRef: RefObject<HTMLDivElement | null>, value: string, enabled: boolean) {
  const [box, setBox] = useState<IndicatorBox | null>(null);
  const measure = useCallback(() => {
    const tab = listRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    setBox((previous) => {
      if (!tab) return null;
      const next = {
        left: tab.offsetLeft,
        top: tab.offsetTop,
        width: tab.offsetWidth,
        height: tab.offsetHeight,
      };
      if (previous && sameBox(previous, next)) return previous;
      return { ...next, animate: previous !== null };
    });
  }, [listRef]);

  useLayoutEffect(() => {
    if (enabled) measure();
  });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!enabled || !list) return;
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(list);
      list.querySelectorAll('[role="tab"]').forEach((tab) => observer.observe(tab));
      void document.fonts?.ready.then(measure);
      return () => observer.disconnect();
    }
  }, [listRef, value, enabled, measure]);

  return box;
}

function LineIndicator({ box }: { box: IndicatorBox }) {
  return (
    <span
      aria-hidden
      data-tab-indicator
      className={cx(
        'bg-role-strong pointer-events-none absolute bottom-0 h-0.5 rounded-full forced-color-adjust-none forced-colors:bg-[Highlight]',
        box.animate && 'transition-[left] duration-(--duration-base) ease-in-out',
      )}
      style={{ left: box.left + (box.width - INDICATOR_WIDTH) / 2, width: INDICATOR_WIDTH }}
    />
  );
}

function ChipIndicator({ box }: { box: IndicatorBox }) {
  return (
    <span
      aria-hidden
      data-tab-indicator
      className={cx(
        pill.thumb,
        'pointer-events-none absolute z-1 forced-color-adjust-none forced-colors:bg-[Highlight]',
        box.animate && 'transition-[left,top,width,height] duration-(--duration-base) ease-in-out',
      )}
      style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
    />
  );
}

export function Tabs<T extends string>({
  id,
  label,
  items,
  value,
  onValueChange,
  variant = 'pill',
  className,
}: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const indicator = useIndicator(listRef, value, variant === 'line' || variant === 'chip');
  const fade = useScrollFade(
    listRef,
    variant === 'chip' || variant === 'line',
    items
      .map(
        (item) =>
          `${item.label}:${typeof item.count === 'number' || typeof item.count === 'string' ? item.count : ''}`,
      )
      .join('|'),
  );
  useLayoutEffect(() => {
    const list = listRef.current;
    if ((variant !== 'chip' && variant !== 'line') || !list) return;
    revealInRow(list, list.querySelector('[aria-selected="true"]'));
  }, [value, variant]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = items.findIndex((item) => item.value === value);
    const next = rovingIndex(event.key, current, items.length, 'horizontal');
    const target = next === undefined ? undefined : items[next];
    if (!target) return;
    event.preventDefault();
    onValueChange(target.value);
    document.getElementById(tabId(id, target.value))?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      data-fade={fade}
      className={cx(
        'flex',
        (variant === 'line' || variant === 'chip') && 'relative',
        (variant === 'chip' || variant === 'line') && scrollFadeClass,
        listLayout[variant],
        className,
      )}
    >
      {variant === 'line' && indicator && <LineIndicator box={indicator} />}
      {variant === 'chip' && indicator && <ChipIndicator box={indicator} />}
      {items.map((item) => {
        const selected = item.value === value;
        const tab = {
          id: tabId(id, item.value),
          role: TAB_ROLE,
          'aria-selected': selected,
          'aria-controls': selected ? panelId(id, item.value) : undefined,
          tabIndex: selected ? 0 : -1,
          onClick: () => onValueChange(item.value),
        } as const;
        if (variant === 'line') {
          return (
            <button
              key={item.value}
              type="button"
              {...tab}
              className={cx(
                'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 border-b-2 border-transparent text-sm font-semibold whitespace-nowrap transition-colors duration-(--duration-fast) forced-colors:border-transparent',
                selected ? 'text-role-text' : 'text-text-secondary can-hover:text-text',
              )}
            >
              {item.label}
              {item.count !== undefined && (
                <CountBadge
                  inline
                  className={cx(
                    'text-[0.71875rem] transition-colors duration-(--duration-fast)',
                    selected ? 'bg-role-strong text-on-role' : 'bg-surface-strong text-text-secondary',
                  )}
                >
                  {item.count}
                </CountBadge>
              )}
            </button>
          );
        }
        return variant === 'tile' ? (
          <TileButton
            key={item.value}
            {...tab}
            icon={item.icon}
            label={item.label}
            selected={selected}
            className="flex-1"
          >
            <span className="text-lg font-bold tabular-nums">{item.count}</span>
          </TileButton>
        ) : (
          <button
            key={item.value}
            type="button"
            {...tab}
            className={cx(
              pill.base,
              variant === 'chip' ? 'inline-flex shrink-0 items-center gap-2 whitespace-nowrap' : 'flex-1',
              selected ? (variant === 'chip' ? pill.onThumb : pill.selected) : pill.idle,
            )}
          >
            {item.label}
            {variant === 'chip' && item.count !== undefined && (
              <>
                {' '}
                <span className={cx('tabular-nums', selected ? 'opacity-85' : 'text-text-muted')}>
                  {item.count}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface TabPanelProps {
  tabsId: string;
  value: string;
  children: ReactNode;
  className?: string;
}

function tabOrder(tabsId: string) {
  return (from: string, to: string) => {
    const previous = document.getElementById(tabId(tabsId, from));
    const next = document.getElementById(tabId(tabsId, to));
    if (!previous || !next || previous === next) return 0;
    return previous.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1;
  };
}

export function TabPanel({ tabsId, value, children, className }: TabPanelProps) {
  return (
    <Swap state={value} direction={tabOrder(tabsId)}>
      <div
        id={panelId(tabsId, value)}
        role="tabpanel"
        aria-labelledby={tabId(tabsId, value)}
        tabIndex={0}
        className={className}
      >
        {children}
      </div>
    </Swap>
  );
}
