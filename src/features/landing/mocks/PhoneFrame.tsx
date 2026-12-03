import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBatteryFull, LuSignal, LuWifi } from 'react-icons/lu';
import { cx } from '@lib/cx';

interface PhoneFrameProps {
  children: ReactNode;
  className?: string;
}

export function PhoneFrame({ children, className }: PhoneFrameProps) {
  const { t } = useTranslation('landing');
  return (
    <div
      className={cx(
        'relative rounded-[44px] bg-[linear-gradient(155deg,#33403f_0%,#111a1b_38%,#0b1213_70%,#26302f_100%)] p-2 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16),inset_0_1px_0_rgb(255_255_255/0.24),0_2px_4px_rgb(0_0_0/0.18),0_48px_96px_-32px_rgb(0_0_0/0.6)]',
        className,
      )}
    >
      <div className="bg-canvas relative flex aspect-[9/19] flex-col overflow-hidden rounded-[36px] shadow-[0_0_0_1px_rgb(0_0_0/0.5)]">
        <div className="text-text relative z-10 flex h-11 shrink-0 items-center justify-between ps-7 pe-6 text-[0.8125rem] font-semibold tabular-nums">
          <span>{t('mock.clock')}</span>
          <span className="flex items-center gap-1 [&_svg]:size-3.5">
            <LuSignal />
            <LuWifi />
            <LuBatteryFull />
          </span>
        </div>
        <span className="absolute top-2.5 left-1/2 z-10 h-6 w-[31%] -translate-x-1/2 rounded-full bg-black" />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <span className="bg-text/70 absolute bottom-1.5 left-1/2 z-10 h-1 w-[34%] -translate-x-1/2 rounded-full" />
        <span data-spotlight className="pointer-events-none absolute inset-0 z-20" />
      </div>
    </div>
  );
}
