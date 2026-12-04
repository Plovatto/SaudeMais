import { useId } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Logo } from '@components/layout/Logo';
import { PulseLine } from '@components/layout/PulseLine';
import { useInView } from '@hooks/useInView';
import { cx } from '@lib/cx';
import { LANDING_REVEAL_ONCE } from '../landing-motion';
import { LANDING_CONTAINER, LANDING_TITLE } from '../landing-sections';
import { useOffscreenPause } from '../useOffscreenPause';
import { useScrollReveal } from '../useScrollReveal';
import { HeroBackdrop } from './HeroBackdrop';
import { LandingCtaPair } from './LandingCta';
import { TITLE_ACCENT } from './title-accent';

export function FinalCta() {
  const { t } = useTranslation('landing');
  const titleId = useId();
  const reveal = useScrollReveal<HTMLDivElement>();
  const [beat, shown] = useInView<HTMLSpanElement>(LANDING_REVEAL_ONCE);
  const [view, offscreen] = useOffscreenPause<HTMLElement>();
  return (
    <section
      ref={view}
      aria-labelledby={titleId}
      data-lp-band="final"
      data-lp-shown={shown ? '' : undefined}
      data-paused={offscreen ? '' : undefined}
      className="pt-[clamp(6rem,12vw,10rem)] pb-[clamp(10rem,16vw,14rem)] text-center [--focus:rgb(255_255_255/0.7)]"
    >
      <HeroBackdrop />
      <div aria-hidden data-lp-final-ecg>
        <PulseLine loop={false} />
      </div>
      <div ref={reveal} className={cx(LANDING_CONTAINER, 'flex flex-col items-center')}>
        <span ref={beat} data-reveal className="inline-grid">
          <span data-lp-heart className="inline-grid">
            <Logo className="w-14" />
          </span>
        </span>
        <h2
          id={titleId}
          tabIndex={-1}
          data-reveal
          data-reveal-title
          className={cx(LANDING_TITLE, 'mt-9 max-w-[16ch] text-white lg:text-[length:clamp(3.5rem,1rem+3.6vw,4.75rem)]')}
        >
          <Trans t={t} i18nKey="finalCta.title" components={TITLE_ACCENT} />
        </h2>
        <div data-reveal className="mt-11 flex w-full justify-center sm:w-auto">
          <LandingCtaPair />
        </div>
      </div>
    </section>
  );
}
