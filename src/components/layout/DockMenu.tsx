import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMenu } from 'react-icons/lu';
import { CloseButton, Dialog } from '@components/ui';
import type { Area } from '@constants/areas';
import { dockTab } from './dock-tab';
import { SidePanel } from './Sidebar';
import type { NavItem } from './useNavItems';

export interface DockMenuProps {
  area: Area;
  menu: NavItem[];
  account: NavItem[];
}

export function DockMenu({ area, menu, account }: DockMenuProps) {
  const { t } = useTranslation(['common', 'nav']);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={dockTab(open)}
      >
        <LuMenu aria-hidden className="size-[22px]" />
        <span className="max-w-full truncate">{t('nav:menu')}</span>
      </button>
      <Dialog
        open={open}
        onClose={close}
        title={t('nav:menu')}
        placement="start"
        fallbackFocus={trigger}
        bare
      >
        {open && (
          <SidePanel
            area={area}
            menu={menu}
            account={account}
            onNavigate={close}
            className="min-h-full pt-[max(22px,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
            action={
              <CloseButton
                onClick={close}
                className="can-hover:bg-white/10 can-hover:text-white -me-1 text-white/75"
              />
            }
          />
        )}
      </Dialog>
    </>
  );
}
