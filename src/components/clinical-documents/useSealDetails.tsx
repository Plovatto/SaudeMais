import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Chevron, Collapse } from '@components/ui';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import type { DocumentSignature } from './documents-api';

const SUBJECT_SEPARATOR = /,\s*(?=[A-Z]+=)/;

export function useSealDetails(signature: DocumentSignature) {
  const { t } = useTranslation('documents');
  const [open, setOpen] = useState(false);
  const id = useId();
  const { certificate, signedAt } = signature;
  if (signature.status !== 'signed' || !certificate || !signedAt) return { toggle: null, panel: null };

  const rows = [
    { label: t('signature.signedAt'), lines: [formatDateTime(signedAt)] },
    { label: t('signature.issuer'), lines: [certificate.issuer] },
    { label: t('signature.subject'), lines: certificate.subject.split(SUBJECT_SEPARATOR) },
    { label: t('signature.serialLabel'), lines: [certificate.serial], mono: true },
  ];

  const toggle = (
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
  );

  const panel = (
    <Collapse open={open} id={id}>
      <div className="rounded-tile border-border bg-surface-muted mt-1 flex flex-col border">
        <dl className="divide-border flex flex-col divide-y">
          {rows.map(({ label, lines, mono }) => (
            <div key={label} className="flex flex-col gap-1 px-3.5 py-2.5">
              <dt className="text-text-muted text-xs">{label}</dt>
              <dd className="flex flex-col gap-0.5">
                {lines.map((line) => (
                  <span
                    key={line}
                    className={cx(
                      'text-text text-[0.8125rem] leading-snug font-medium',
                      mono ? 'font-mono text-xs break-all' : 'break-words',
                    )}
                  >
                    {line}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <p className="border-border text-text-muted border-t px-3.5 py-2.5 text-xs">{t('signature.demo')}</p>
      </div>
    </Collapse>
  );

  return { toggle, panel };
}
