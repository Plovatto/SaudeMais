import type { IconType } from 'react-icons';
import { LuCalendarDays, LuFlaskConical, LuHouse, LuUserRound } from 'react-icons/lu';
import { cx } from '@lib/cx';

const MOCK_NAV: readonly { key: string; Icon: IconType }[] = [
  { key: 'home', Icon: LuHouse },
  { key: 'agenda', Icon: LuCalendarDays },
  { key: 'exams', Icon: LuFlaskConical },
  { key: 'profile', Icon: LuUserRound },
];

export function MockNav({ className }: { className?: string }) {
  return (
    <div
      className={cx(
        'border-border bg-surface flex shrink-0 justify-around border-t px-4 pt-2.5 pb-6',
        className,
      )}
    >
      {MOCK_NAV.map(({ key, Icon }, index) => (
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
