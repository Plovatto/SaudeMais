import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuUserX } from 'react-icons/lu';
import { Button, SectionCard, SettingRow } from '@components/ui';
import { softTones, tile } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import { cx } from '@lib/cx';
import { DeleteAccountDialog } from './DeleteAccountDialog';

export function DangerZoneSection({ roles }: { roles: readonly Role[] }) {
  const { t } = useTranslation('privacy');
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const deletable = roles.length > 0 && roles.every((role) => role === 'patient');

  return (
    <SectionCard
      title={t('danger.title')}
      className="border-[color-mix(in_oklab,var(--danger)_30%,var(--border))]"
    >
      <SettingRow
        className="gap-4 pt-1"
        leading={
          <span aria-hidden className={cx(tile, softTones.danger)}>
            <LuUserX />
          </span>
        }
        title={t('danger.row')}
        meta={deletable ? t('danger.meta') : t('danger.staffNote')}
        trailing={
          deletable && (
            <Button
              ref={trigger}
              variant="danger-soft-outline"
              size="sm"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
            >
              {t('danger.action')}
            </Button>
          )
        }
      />
      {deletable && (
        <DeleteAccountDialog open={open} onClose={() => setOpen(false)} fallbackFocus={trigger} />
      )}
    </SectionCard>
  );
}
