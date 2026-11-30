import { LuSparkles } from 'react-icons/lu';
import { cx } from '@lib/cx';

export function AssistantMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        'bg-role-soft text-role-text grid size-7 shrink-0 place-items-center rounded-full [&_svg]:size-[15px]',
        className,
      )}
    >
      <LuSparkles />
    </span>
  );
}
