import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { cascade } from '@lib/cascade';
import { MOTION_MS } from '@lib/motion';
import { cx } from '@lib/cx';
import { IconButton } from './IconButton';
import { floatingPanel } from './styles';
import { useFloating } from './useFloating';

export interface PopoverProps {
  label: string;
  icon: ReactNode;
  badge?: ReactNode;
  title: string;
  align?: 'start' | 'end';
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
  panelClassName?: string;
}

export function Popover({
  label,
  icon,
  badge,
  title,
  align = 'end',
  children,
  className,
  panelClassName,
}: PopoverProps) {
  const { open, setOpen, dismiss, rootRef, contentId, triggerProps, placement, presence } = useFloating(
    align,
    MOTION_MS.baseExit,
  );
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !panelRef.current) return undefined;
    return cascade(panelRef.current, { start: MOTION_MS.fast });
  }, [open]);

  return (
    <div ref={rootRef} className={cx('relative', className)}>
      <span className="relative inline-flex">
        <IconButton
          {...triggerProps}
          label={label}
          icon={icon}
          aria-haspopup="dialog"
          onClick={() => setOpen((current) => !current)}
        />
        {badge && <span className="pointer-events-none">{badge}</span>}
      </span>
      {presence.mounted && (
        <div
          ref={panelRef}
          id={contentId}
          inert={presence.leaving}
          role="dialog"
          aria-label={title}
          style={placement.style}
          tabIndex={-1}
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest('a')) dismiss('outside');
          }}
          className={cx(
            floatingPanel(placement.align, placement.side, presence.leaving),
            'w-[min(22rem,calc(100vw-2rem))] p-4 focus-visible:-outline-offset-2',
            placement.align === 'end' ? 'origin-top-right' : 'origin-top-left',
            presence.leaving ? 'motion-safe:animate-popover-out' : 'motion-safe:animate-popover-in',
            panelClassName,
          )}
        >
          {typeof children === 'function' ? children(() => dismiss('escape')) : children}
        </div>
      )}
    </div>
  );
}
