import { useId, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuShieldCheck } from 'react-icons/lu';
import { Button, FormAlert, Reveal } from '@components/ui';
import { tile } from '@components/ui/styles';
import { errorMessage } from '@lib/messages/errors';

export interface ConsentNoticeProps {
  onAccept: () => void;
  accepting: boolean;
  error: unknown;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}

export function ConsentNotice({ onAccept, accepting, error, buttonRef }: ConsentNoticeProps) {
  const { t } = useTranslation('assistant');
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="motion-safe:animate-rise flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span aria-hidden className={tile}>
          <LuShieldCheck />
        </span>
        <div className="flex flex-col gap-1">
          <h3 id={titleId} className="text-text text-[0.9375rem] font-semibold">
            {t('consent.title')}
          </h3>
          <p className="text-text-secondary text-[0.8125rem] leading-relaxed">{t('consent.text')}</p>
        </div>
      </div>
      <Reveal value={error} className="[--reveal-gap:--spacing(3)]">
        {(shown) => <FormAlert>{errorMessage(shown)}</FormAlert>}
      </Reveal>
      <Button ref={buttonRef} fullWidth loading={accepting} onClick={onAccept}>
        {t('consent.accept')}
      </Button>
    </section>
  );
}
