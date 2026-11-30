import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LuBuilding2,
  LuClock,
  LuFingerprint,
  LuHourglass,
  LuShieldAlert,
  LuShieldCheck,
  LuShieldOff,
  LuShieldQuestion,
} from 'react-icons/lu';
import { IconSlot, InfoList, StatusChip } from '@components/ui';
import { softTones, type SoftTone } from '@components/ui/styles';
import type { SignatureCheck } from '@components/clinical-documents/documents-api';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';

const VERDICTS: Record<SignatureCheck['status'], { icon: ReactNode; tone: SoftTone }> = {
  valid: { icon: <LuShieldCheck />, tone: 'success' },
  invalid: { icon: <LuShieldAlert />, tone: 'danger' },
  pending: { icon: <LuHourglass />, tone: 'warning' },
  unsigned: { icon: <LuShieldOff />, tone: 'neutral' },
  cancelled: { icon: <LuShieldOff />, tone: 'neutral' },
  unverifiable: { icon: <LuShieldQuestion />, tone: 'neutral' },
};

export function SignatureVerdict({
  signature,
  className,
}: {
  signature: SignatureCheck;
  className?: string;
}) {
  const { t } = useTranslation('documents');
  const titleId = useId();
  const { icon, tone } = VERDICTS[signature.status];
  const { certificate, signedAt } = signature;

  return (
    <section
      aria-labelledby={titleId}
      className={cx('border-border flex flex-col gap-4 border-t pt-4', className)}
    >
      <div className="flex items-start gap-3">
        <IconSlot
          className={cx(
            softTones[tone],
            'size-9 shrink-0 justify-center rounded-full text-base',
            signature.status === 'pending' && 'motion-safe:animate-pulse',
          )}
        >
          {icon}
        </IconSlot>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-text-muted text-xs" id={titleId}>
            {t('verify.signatureTitle')}
          </p>
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-text text-sm font-semibold">
              {t(`verify.signatureStates.${signature.status}`)}
            </span>
            {signature.environment && <StatusChip tone="neutral">{t('verify.demo')}</StatusChip>}
          </p>
          <p className="text-text-secondary text-[0.8125rem]">
            {t(`verify.signatureTexts.${signature.status}`)}
          </p>
        </div>
      </div>
      {certificate && signedAt && (
        <InfoList
          className="pl-12"
          items={[
            {
              key: 'certificate',
              icon: <LuFingerprint />,
              label: t('verify.certificate'),
              boxed: false,
              value: certificate.subject,
            },
            {
              key: 'issuer',
              icon: <LuBuilding2 />,
              label: t('verify.issuer'),
              boxed: false,
              value: certificate.issuer,
              hint: (
                <span className="break-all">{t('signature.serial', { serial: certificate.serial })}</span>
              ),
            },
            {
              key: 'signedAt',
              icon: <LuClock />,
              label: t('verify.signedAt'),
              boxed: false,
              value: formatDateTime(signedAt),
            },
          ]}
        />
      )}
    </section>
  );
}
