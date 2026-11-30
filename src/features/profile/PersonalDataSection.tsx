import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuLock } from 'react-icons/lu';
import { Button, SectionCard } from '@components/ui';
import { ghostEnd } from '@components/ui/styles';
import { sexLabels } from '@constants/sexes';
import type { CurrentUser } from '@lib/auth/useSession';
import { formatCpf } from '@lib/cpf';
import { birthDateText, phoneText } from './profile-text';

function Missing({ required = false }: { required?: boolean }) {
  const { t } = useTranslation(['profile', 'identity']);
  return required ? (
    <span className="text-warning-text font-medium">{t('identity:section.missing')}</span>
  ) : (
    <span className="text-text-muted font-normal">{t('personal.missing')}</span>
  );
}

function Row({ label, value, extra }: { label: string; value: ReactNode; extra?: ReactNode }) {
  return (
    <div className="grid gap-0.5 px-4 py-[13px] sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center sm:gap-3 sm:px-5 sm:py-[15px]">
      <dt className="text-text-muted text-xs sm:text-[0.8125rem]">{label}</dt>
      <dd className="flex min-w-0 items-center gap-3">
        <span className="text-text min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">
          {value}
        </span>
        {extra}
      </dd>
    </div>
  );
}

export interface PersonalDataSectionProps {
  user: CurrentUser;
  withIdentity: boolean;
  onEdit: () => void;
}

export function PersonalDataSection({ user, withIdentity, onEdit }: PersonalDataSectionProps) {
  const { t } = useTranslation(['profile', 'common', 'identity']);
  return (
    <SectionCard
      title={t('personal.title')}
      flush
      action={
        <Button
          variant="ghost"
          size="sm"
          onClick={onEdit}
          aria-label={t('personal.editLabel')}
          className={ghostEnd}
        >
          {t('personal.edit')}
        </Button>
      }
    >
      <dl className="divide-border flex flex-col divide-y">
        <Row label={t('common:fields.fullName')} value={user.fullName} />
        <Row
          label={t('common:fields.email')}
          value={user.email}
          extra={
            <span className="text-text-muted inline-flex items-center gap-1.5 text-xs">
              <LuLock aria-hidden className="size-3 shrink-0 -translate-y-px" />
              {t('personal.fixed')}
              <span className="sr-only">{t('personal.fixedNote')}</span>
            </span>
          }
        />
        <Row
          label={t('common:fields.phone')}
          value={<span className="tabular-nums">{phoneText(user.phone) ?? <Missing />}</span>}
        />
        {withIdentity && (
          <>
            <Row
              label={t('identity:fields.cpf')}
              value={
                <span className="tabular-nums">{user.cpf ? formatCpf(user.cpf) : <Missing required />}</span>
              }
            />
            <Row
              label={t('identity:fields.sex')}
              value={user.sex ? sexLabels[user.sex] : <Missing required />}
            />
            <Row
              label={t('personal.birthDate')}
              value={
                <span className="tabular-nums">
                  {user.birthDate ? birthDateText(user.birthDate) : <Missing required />}
                </span>
              }
            />
          </>
        )}
      </dl>
    </SectionCard>
  );
}
