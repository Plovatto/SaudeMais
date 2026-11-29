import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusChip } from '@components/ui';
import type { Role } from '@constants/areas';
import { cx } from '@lib/cx';
import { ROLE_META } from './role-meta';

const ROLE_ORDER: readonly Role[] = ['doctor', 'admin', 'patient'];

export function StatusBadge({ inactive }: { inactive: boolean }) {
  const { t } = useTranslation('adminUsers');
  return (
    <StatusChip tone={inactive ? 'neutral' : 'success'}>
      {t(inactive ? 'status.inactive' : 'status.active')}
    </StatusChip>
  );
}

export function RoleSummary({ roles, className }: { roles: readonly Role[]; className?: string }) {
  useTranslation();
  const [initialRoles] = useState(roles);
  const main = ROLE_ORDER.filter((role) => role !== 'patient' && roles.includes(role));
  const shown = main.length > 0 ? main : (['patient'] as const);
  const Icon = ROLE_META[shown[0] ?? 'patient'].icon;
  return (
    <span
      className={cx(
        'text-text-secondary flex items-center gap-1.5 text-[0.8125rem] whitespace-nowrap',
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {shown.map((role, index) => (
        <Fragment key={role}>
          {index > 0 && <span aria-hidden>·</span>}
          <span className={initialRoles.includes(role) ? undefined : 'motion-safe:animate-pop inline-block'}>
            {ROLE_META[role].label}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
