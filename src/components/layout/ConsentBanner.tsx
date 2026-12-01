import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, TextLink } from '@components/ui';
import { useConsent } from '@hooks/useConsent';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { usePresence } from '@hooks/usePresence';
import { analyticsEnabled } from '@lib/analytics';
import { decideConsent, type ConsentChoice } from '@lib/consent';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';

export function ConsentBanner() {
  const { t } = useTranslation(['common', 'nav']);
  const { asking, requests } = useConsent();
  const localize = useLocalizedPath();
  const ref = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const { mounted, leaving } = usePresence(analyticsEnabled && asking, MOTION_MS.baseExit);

  useEffect(() => {
    const banner = ref.current;
    if (!banner || requests === 0) return;
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== document.body && !banner.contains(focused)) {
      returnTo.current = focused;
    }
    banner.focus();
  }, [requests]);

  if (!mounted) return null;

  const decide = (choice: ConsentChoice) => {
    const target = returnTo.current?.isConnected ? returnTo.current : null;
    returnTo.current = null;
    decideConsent(choice);
    target?.focus({ preventScroll: true });
  };

  return (
    <section
      ref={ref}
      data-vt="consent"
      tabIndex={-1}
      inert={leaving}
      aria-labelledby="consent-title"
      className={cx(
        'bg-surface text-text border-border rounded-card shadow-overlay fixed inset-x-4 bottom-4 z-[90] mx-auto flex max-w-[460px] flex-col gap-4 border p-5 focus-visible:outline-none lg:start-6 lg:end-auto lg:bottom-6 lg:mx-0',
        leaving ? 'motion-safe:animate-fade-out' : 'motion-safe:animate-rise',
      )}
    >
      <div className="flex flex-col gap-1.5">
        <p id="consent-title" className="text-[0.9375rem] font-semibold">
          {t('consent.title')}
        </p>
        <p className="text-text-secondary text-sm leading-relaxed">
          {t('consent.text')} <TextLink to={localize('/privacidade')}>{t('nav:pages.privacy')}</TextLink>
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-2.5">
        <Button variant="secondary" onClick={() => decide('denied')}>
          {t('actions.decline')}
        </Button>
        <Button onClick={() => decide('granted')}>{t('actions.accept')}</Button>
      </div>
    </section>
  );
}
