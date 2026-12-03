import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { useIndicator, type IndicatorBox } from '@hooks/useIndicator';
import { scrollFadeClass, useScrollFade } from '@hooks/useScrollFade';
import { cx } from '@lib/cx';
import { MOTION_EASE, MOTION_MS, motionAllowed } from '@lib/motion';
import { revealInRow } from '@lib/scroll-row';
import { rovingIndex } from '@lib/roving-index';
import { CountBadge } from './CountBadge';
import { IconSlot } from './IconSlot';
import { pill } from './styles';
import { Swap } from './Swap';
import { panelId, tabId, tabOrder } from './tab-ids';
import { TileButton } from './TileButton';

const TAB_ROLE = 'tab';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: ReactNode;
  accessory?: ReactNode;
}

export interface TabsProps<T extends string> {
  id: string;
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
  variant?: 'pill' | 'tile' | 'line' | 'chip' | 'list';
  orientation?: 'horizontal' | 'vertical';
  className?: string | undefined;
}

const listLayout: Record<NonNullable<TabsProps<string>['variant']>, string> = {
  pill: 'gap-3',
  tile: 'gap-3',
  line: 'gap-6 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--border)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
  chip: '-mx-1 gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden',
  list: 'gap-1.5',
};

const listTab = {
  base: 'relative flex min-h-16 flex-1 items-center overflow-hidden rounded-card font-semibold transition-[background-color,color,box-shadow,scale] duration-(--duration-slow) ease-out pressable:scale-97',
  horizontal: 'flex-col justify-center gap-1.5 px-2 py-2.5 text-center text-sm',
  vertical: 'gap-3.5 px-4 py-3 text-start text-base',
  selected: 'bg-surface text-text shadow-card',
  idle: 'text-text-secondary can-hover:bg-surface/60 can-hover:text-text',
  icon: 'bg-role-soft text-role-strong size-9 justify-center rounded-full transition-colors duration-(--duration-slow) [&_svg]:size-[1.125rem]',
};

const INDICATOR_WIDTH = 32;

const LABEL = '[data-tab-label]';

const STRETCH = 2.4;

function useStretch(ref: RefObject<HTMLElement | null>, left: number, animate: boolean) {
  const last = useRef(left);
  useLayoutEffect(() => {
    const node = ref.current;
    const moved = last.current !== left;
    last.current = left;
    if (!node || !moved || !animate || !motionAllowed() || typeof node.animate !== 'function') return;
    node.animate([{ scale: '1 1' }, { scale: `${STRETCH} 1`, offset: 0.35 }, { scale: '1 1' }], {
      duration: MOTION_MS.slow,
      easing: MOTION_EASE.out,
    });
  }, [ref, left, animate]);
}

function LineIndicator({ box }: { box: IndicatorBox }) {
  const ref = useRef<HTMLSpanElement>(null);
  useStretch(ref, box.left, box.animate);
  return (
    <span
      ref={ref}
      aria-hidden
      data-tab-indicator
      className={cx(
        'bg-role-strong pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full forced-color-adjust-none forced-colors:bg-[Highlight]',
        box.animate && 'transition-[translate] duration-(--duration-slow) ease-out',
      )}
      style={{ translate: `${box.left + (box.width - INDICATOR_WIDTH) / 2}px 0`, width: INDICATOR_WIDTH }}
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
        'pointer-events-none absolute top-0 left-0 z-1 forced-color-adjust-none forced-colors:bg-[Highlight]',
        box.animate && 'transition-[translate,width] duration-(--duration-slow) ease-out',
      )}
      style={{ translate: `${box.left}px ${box.top}px`, width: box.width, height: box.height }}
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
  orientation = 'horizontal',
  className,
}: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const indicator = useIndicator(listRef, value, variant === 'line' || variant === 'chip', {
    active: '[role="tab"][aria-selected="true"]',
    item: '[role="tab"]',
    label: variant === 'line' ? LABEL : undefined,
  });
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
    const next = rovingIndex(event.key, current, items.length, orientation);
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
      aria-orientation={orientation === 'vertical' ? orientation : undefined}
      onKeyDown={onKeyDown}
      data-fade={fade}
      className={cx(
        'flex',
        orientation === 'vertical' && 'flex-col',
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
        if (variant === 'list') {
          return (
            <button
              key={item.value}
              type="button"
              {...tab}
              className={cx(listTab.base, listTab[orientation], selected ? listTab.selected : listTab.idle)}
            >
              {item.icon && <IconSlot className={listTab.icon}>{item.icon}</IconSlot>}
              <span>{item.label}</span>
              {item.accessory}
            </button>
          );
        }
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
              <span data-tab-label>{item.label}</span>
              {item.count !== undefined && (
                <CountBadge
                  inline
                  className={cx(
                    'h-[1.125rem] min-w-[1.125rem] px-1.5 text-[0.6875rem] leading-[1.125rem] font-semibold transition-colors duration-(--duration-base)',
                    selected
                      ? 'bg-role-soft text-role-text'
                      : 'bg-surface-muted text-text-muted ring-border ring-1 ring-inset',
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
  swap?: boolean;
}

export function TabPanel({ tabsId, value, children, className, swap = true }: TabPanelProps) {
  const panel = (
    <div
      id={panelId(tabsId, value)}
      data-cascade
      role="tabpanel"
      aria-labelledby={tabId(tabsId, value)}
      tabIndex={0}
      className={className}
    >
      {children}
    </div>
  );
  if (!swap) return panel;
  return (
    <Swap state={value} direction={tabOrder(tabsId)} sequential>
      {panel}
    </Swap>
  );
}
