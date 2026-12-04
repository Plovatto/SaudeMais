import { useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuCopy } from 'react-icons/lu';
import { Button, Dialog, FormAlert, Input } from '@components/ui';
import { useCopy } from '@hooks/useCopy';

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
  const { copied: confirmed, restored, copy: writeClipboard, clear, reset } = useCopy(COPIED_ICON_MS);

  const copy = async (value: string) => {
    flushSync(() => {
      setStatus('idle');
      clear();
    });
    if (await writeClipboard(value)) {
      setStatus('copied');
    } else {
      inputRef.current?.focus();
      inputRef.current?.select();
      setStatus('manual');
    }
  };

  const close = () => {
    setStatus('idle');
    reset();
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
          <p role="status" className="text-text-secondary -mt-2 min-h-5 text-sm">
            {status === 'idle' ? '' : t(`apiKey.status.${status}`)}
          </p>
          <div className="flex flex-wrap justify-end gap-3">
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
