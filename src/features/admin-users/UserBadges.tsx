import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuTriangleAlert } from 'react-icons/lu';
import { StatusChip } from '@components/ui';
import type { Role } from '@constants/areas';
import { cx } from '@lib/cx';
import { ROLE_META } from './role-meta';

const ROLE_ORDER: readonly Role[] = ['doctor', 'admin', 'patient'];

type Status = 'active' | 'inactive' | 'deleted';

const STATUS_TONES = { active: 'success', inactive: 'neutral', deleted: 'danger' } as const;

export function StatusBadge({ inactive, deleted = false }: { inactive: boolean; deleted?: boolean }) {
  const { t } = useTranslation('adminUsers');
  const status: Status = deleted ? 'deleted' : inactive ? 'inactive' : 'active';
  return <StatusChip tone={STATUS_TONES[status]}>{t(`status.${status}`)}</StatusChip>;
}

export function SpecialtyLimitBadge() {
  const { t } = useTranslation('adminUsers');
  return (
    <StatusChip tone="warning" icon={<LuTriangleAlert />}>
      <span className="sm:hidden" aria-hidden>
        {t('specialtyLimitShort')}
      </span>
      <span className="max-sm:sr-only">{t('specialtyLimit')}</span>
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
