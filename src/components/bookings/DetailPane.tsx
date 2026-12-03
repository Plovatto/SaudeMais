import type { ReactNode } from 'react';
import { Dialog, Swap } from '@components/ui';
import { cx } from '@lib/cx';

export interface DetailPaneView {
  sheet: boolean;
  onClose: () => void;
}

interface DetailPaneProps {
  desktop: boolean;
  label: string;
  open: boolean;
  paneKey: string | undefined;
  desktopVisible?: boolean;
  className?: string;
  onClose: () => void;
  children: (view: DetailPaneView) => ReactNode;
}

const NO_KEY = 'none';

function SidePane({
  label,
  paneKey,
  className,
  onClose,
  children,
}: Pick<DetailPaneProps, 'label' | 'paneKey' | 'className' | 'onClose' | 'children'>) {
  return (
    <aside
      aria-label={label}
      className={cx(
        'rounded-card border-border bg-surface motion-safe:animate-fade sticky top-4 overflow-clip border transition-shadow duration-(--duration-slow)',
        className,
        paneKey === undefined ? 'shadow-card' : 'shadow-raised',
      )}
    >
      <Swap state={paneKey ?? NO_KEY} sequential>
        {children({ sheet: false, onClose })}
      </Swap>
    </aside>
  );
}

function SheetPane({
  label,
  open,
  onClose,
  children,
}: Pick<DetailPaneProps, 'label' | 'open' | 'onClose' | 'children'>) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={label}
      placement="drawer"
      bare
      className="max-sm:min-h-[min(36rem,85dvh)]"
    >
      {open && children({ sheet: true, onClose })}
    </Dialog>
  );
}

export function DetailPane({ desktop, open, desktopVisible = open, ...pane }: DetailPaneProps) {
  if (desktop) return desktopVisible && <SidePane {...pane} />;
  return <SheetPane {...pane} open={open} />;
}
