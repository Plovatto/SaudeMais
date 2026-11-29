import { useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuCopy } from 'react-icons/lu';
import { Button, Dialog, FormAlert, Input } from '@components/ui';

export interface ApiKeyDialogProps {
  apiKey: string | null;
  onClose: () => void;
  fallbackFocus: RefObject<HTMLElement | null>;
}

type CopyStatus = 'idle' | 'copied' | 'manual';

const COPIED_ICON_MS = 1500;

export function ApiKeyDialog({ apiKey, onClose, fallbackFocus }: ApiKeyDialogProps) {
  const { t } = useTranslation('adminSettings');
  const inputRef = useRef<HTMLInputElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<CopyStatus>('idle');
  const [confirmed, setConfirmed] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => {
      setConfirmed(false);
      setRestored(true);
    }, COPIED_ICON_MS);
    return () => clearTimeout(timer);
  }, [confirmed]);

  const copy = async (value: string) => {
    flushSync(() => {
      setStatus('idle');
      setConfirmed(false);
    });
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
      setConfirmed(true);
    } catch {
      inputRef.current?.focus();
      inputRef.current?.select();
      setStatus('manual');
    }
  };

  const close = () => {
    setStatus('idle');
    setConfirmed(false);
    setRestored(false);
    onClose();
  };

  return (
    <Dialog
      open={apiKey !== null}
      onClose={close}
      title={t('apiKey.title')}
      description={t('apiKey.description')}
      dismissible={false}
      initialFocus={copyRef}
      fallbackFocus={fallbackFocus}
    >
      {apiKey !== null && (
        <>
          <FormAlert tone="warning" role="note">
            {t('apiKey.warning')}
          </FormAlert>
          <Input
            ref={inputRef}
            label={t('apiKey.label')}
            value={apiKey}
            readOnly
            spellCheck={false}
            autoComplete="off"
            onFocus={(event) => event.currentTarget.select()}
            className="[&_input]:font-mono [&_input]:text-sm"
          />
          <div className="flex flex-wrap items-center justify-end gap-3">
            <p role="status" className="text-text-secondary min-w-0 flex-1 basis-48 text-sm">
              {status === 'idle' ? '' : t(`apiKey.status.${status}`)}
            </p>
            <Button
              ref={copyRef}
              variant="secondary"
              icon={
                confirmed ? (
                  <LuCheck key="copied" className="motion-safe:animate-badge" />
                ) : (
                  <LuCopy key="copy" className={restored ? 'motion-safe:animate-fade' : undefined} />
                )
              }
              onClick={() => void copy(apiKey)}
            >
              {t('apiKey.copy')}
            </Button>
            <Button onClick={close}>{t('apiKey.done')}</Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
