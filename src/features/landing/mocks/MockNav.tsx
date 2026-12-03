import type { IconType } from 'react-icons';
import {
  LuCalendarDays,
  LuChartColumn,
  LuClipboardList,
  LuFlaskConical,
  LuHouse,
  LuLayoutDashboard,
  LuSettings,
  LuUserRound,
  LuUsers,
} from 'react-icons/lu';
import type { Role } from '@constants/roles';
import { cx } from '@lib/cx';

const MOCK_NAV: Record<Role, readonly { key: string; Icon: IconType }[]> = {
  patient: [
    { key: 'home', Icon: LuHouse },
    { key: 'agenda', Icon: LuCalendarDays },
    { key: 'exams', Icon: LuFlaskConical },
    { key: 'profile', Icon: LuUserRound },
  ],
  doctor: [
    { key: 'agenda', Icon: LuCalendarDays },
    { key: 'patients', Icon: LuUsers },
    { key: 'charts', Icon: LuClipboardList },
    { key: 'profile', Icon: LuUserRound },
  ],
  admin: [
    { key: 'dashboard', Icon: LuLayoutDashboard },
    { key: 'users', Icon: LuUsers },
    { key: 'reports', Icon: LuChartColumn },
    { key: 'settings', Icon: LuSettings },
  ],
};

const layouts = {
  dock: 'border-border bg-surface shrink-0 justify-around border-t px-4 pt-2.5 pb-6',
  rail: 'flex-col items-center gap-2',
};

interface MockNavProps {
  role: Role;
  layout: keyof typeof layouts;
  className?: string;
}

export function MockNav({ role, layout, className }: MockNavProps) {
  return (
    <div className={cx('flex', layouts[layout], className)}>
      {MOCK_NAV[role].map(({ key, Icon }, index) => (
        <span
          key={key}
          className={cx(
            'grid size-9 place-items-center rounded-full',
            index === 0 ? 'bg-role-soft text-role-strong' : 'text-text-muted',
          )}
        >
          <Icon aria-hidden className="size-5" />
        </span>
      ))}
    </div>
  );
}
