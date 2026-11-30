import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuShieldCheck } from 'react-icons/lu';
import { Chevron, Collapse, StatusChip } from '@components/ui';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import type { DocumentSignature } from './documents-api';

export function SignatureChip({ signature }: { signature: DocumentSignature }) {
  const { t } = useTranslation('documents');
  if (signature.status === 'signed') {
    return (
      <StatusChip tone="success" icon={<LuShieldCheck />}>
        {t('signature.signed')}
      </StatusChip>
    );
  }
  if (signature.status !== 'pending') return null;
  return (
    <StatusChip tone="warning" className="motion-safe:before:animate-pulse">
      {t('signature.pending')}
    </StatusChip>
  );
}

export function SealDetails({ signature }: { signature: DocumentSignature }) {
  const { t } = useTranslation('documents');
  const [open, setOpen] = useState(false);
  const id = useId();
  const { certificate, signedAt } = signature;
  if (signature.status !== 'signed' || !certificate || !signedAt) return null;

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="text-role-text inline-flex min-h-8 w-fit items-center gap-1 text-[0.8125rem] font-semibold"
      >
        {t('signature.details')}
        <Chevron className={cx(open && 'rotate-90')} />
      </button>
      <Collapse open={open} id={id}>
        <div className="rounded-tile border-border bg-surface-muted mt-1 flex flex-col gap-3 border p-3">
          <dl className="flex flex-col gap-2.5 text-[0.8125rem]">
            {[
              [t('signature.signedAt'), formatDateTime(signedAt)],
              [t('signature.issuer'), certificate.issuer],
              [t('signature.subject'), certificate.subject],
              [t('signature.serialLabel'), certificate.serial],
            ].map(([label, value], index, rows) => (
              <div key={label} className="flex flex-col gap-0.5">
                <dt className="text-text-muted text-xs">{label}</dt>
                <dd
                  className={cx(
                    'text-text font-medium break-words',
                    index === rows.length - 1 && 'font-mono text-xs break-all',
                  )}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-text-muted text-xs">{t('signature.demo')}</p>
        </div>
      </Collapse>
    </div>
  );
}
