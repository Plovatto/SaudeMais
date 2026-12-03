import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { heroBackdrop } from '@components/layout/auth-backdrop';
import { Logo } from '@components/layout/Logo';
import { PulseLine } from '@components/layout/PulseLine';
import { useInView } from '@hooks/useInView';
import { cx } from '@lib/cx';
import { LANDING_REVEAL_ONCE } from '../landing-motion';
import { LANDING_CONTAINER, LANDING_SECTION_PAD, LANDING_TITLE } from '../landing-sections';
import { useScrollReveal } from '../useScrollReveal';
import { LandingCtaPair } from './LandingCta';

export function FinalCta() {
  const { t } = useTranslation('landing');
  const titleId = useId();
  const reveal = useScrollReveal<HTMLElement>();
  const [draw, shown] = useInView<HTMLDivElement>(LANDING_REVEAL_ONCE);
  return (
    <section ref={reveal} aria-labelledby={titleId} className={cx(LANDING_SECTION_PAD, 'max-md:pb-0')}>
      <div className={cx(LANDING_CONTAINER, 'max-md:px-0')}>
        <div
          ref={draw}
          data-reveal
          data-lp-draw
          data-lp-final
          data-lp-shown={shown ? '' : undefined}
          className={cx(
            heroBackdrop,
            'relative isolate flex flex-col items-center overflow-hidden px-[clamp(1.25rem,4vw,2.5rem)] py-[clamp(3.5rem,7vw,6rem)] text-center text-white [--focus:rgb(255_255_255/0.7)] md:rounded-[32px]',
          )}
        >
          <span aria-hidden data-lp-grain className="pointer-events-none absolute inset-0 -z-5" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-5 translate-y-1/4 opacity-50"
          >
            <PulseLine loop={false} trace={false} className="w-full" />
          </div>
          <span data-lp-heart className="inline-grid">
            <Logo className="w-12" />
          </span>
          <h2
            id={titleId}
            tabIndex={-1}
            data-reveal
            data-reveal-title
            className={cx(LANDING_TITLE, 'mt-8 text-white')}
          >
            {t('finalCta.title')}
          </h2>
          <LandingCtaPair className="mt-10" />
        </div>
      </div>
    </section>
  );
}
