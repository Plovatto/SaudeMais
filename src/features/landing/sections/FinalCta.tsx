import { useId } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { LANDING_CONTAINER, LANDING_SECTION_PAD } from '../landing-sections';
import { useOffscreenPause } from '../useOffscreenPause';
import { useScrollReveal } from '../useScrollReveal';
import { HeroBackdrop } from './HeroBackdrop';
import { LandingCtaPair } from './LandingCta';
import { SectionIntro } from './SectionIntro';
import { TITLE_ACCENT } from './title-accent';

export function FinalCta() {
  const { t } = useTranslation('landing');
  const titleId = useId();
  const reveal = useScrollReveal<HTMLDivElement>();
  const [view, offscreen] = useOffscreenPause<HTMLElement>();
  return (
    <section
      ref={view}
      aria-labelledby={titleId}
      data-lp-band="final"
      data-paused={offscreen ? '' : undefined}
      className={cx(LANDING_SECTION_PAD, '[--focus:rgb(255_255_255/0.7)]')}
    >
      <HeroBackdrop />
      <div ref={reveal} className={cx(LANDING_CONTAINER, 'flex flex-col items-center')}>
        <SectionIntro
          tone="band"
          centered
          titleId={titleId}
          title={<Trans t={t} i18nKey="finalCta.title" components={TITLE_ACCENT} />}
          lead={t('finalCta.lead')}
        />
        <div data-reveal className="mt-10 flex w-full justify-center sm:w-auto">
          <LandingCtaPair />
        </div>
      </div>
    </section>
  );
}
