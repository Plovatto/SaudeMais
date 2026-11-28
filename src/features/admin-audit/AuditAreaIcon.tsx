import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { areaOf } from './audit-catalog';

export function AuditAreaIcon({ action }: { action: string }) {
  const area = areaOf(action);
  return (
    <span
      aria-hidden
      className={cx(
        'grid size-10 shrink-0 place-items-center rounded-[11px] [&_svg]:size-[18px]',
        softTones[area.tone],
      )}
    >
      <area.icon />
    </span>
  );
}
