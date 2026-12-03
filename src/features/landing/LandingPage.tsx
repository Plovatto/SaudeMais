import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MainContent } from '@components/layout/MainContent';
import { PAGE_TITLE_ID, PageTitle } from '@components/layout/PageTitle';
import { ButtonLink } from '@components/ui';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { LANDING_ENTRANCE_KEY } from './landing-motion';
import { LANDING_SECTION, LANDING_SECTIONS, SECTION_ANCHOR_CLASS, sectionTitleId } from './landing-sections';
import { LandingFooter } from './sections/LandingFooter';
import { LandingHeader } from './sections/LandingHeader';
import { useEntranceOnce } from './useEntranceOnce';
import './landing-motion.css';

export function LandingPage() {
  const { t } = useTranslation('landing');
  const localize = useLocalizedPath();
  const entrance = useEntranceOnce(LANDING_ENTRANCE_KEY);
  const heroEnd = useRef<HTMLSpanElement>(null);
  return (
    <>
      <LandingHeader heroEndRef={heroEnd} entrance={entrance} />
      <MainContent className="max-w-5xl px-4 pb-16">
        <section
          aria-labelledby={PAGE_TITLE_ID}
          className="relative flex flex-col items-start gap-4 pt-28 pb-12"
        >
          <span
            ref={heroEnd}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 bottom-20"
          />
          <PageTitle>{t('hero.title')}</PageTitle>
          <p className="text-text-secondary max-w-xl">{t('hero.lead')}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={localize('/cadastro')}>{t('hero.signUp')}</ButtonLink>
            <ButtonLink to={localize('/login')} variant="secondary">
              {t('hero.signIn')}
            </ButtonLink>
          </div>
        </section>
        {LANDING_SECTIONS.map((section) => (
          <section
            key={section}
            id={LANDING_SECTION[section]}
            aria-labelledby={sectionTitleId(section)}
            className={SECTION_ANCHOR_CLASS}
          >
            <h2 id={sectionTitleId(section)} tabIndex={-1} className="focus-visible:outline-none">
              {t(`nav.${section}`)}
            </h2>
          </section>
        ))}
      </MainContent>
      <LandingFooter />
    </>
  );
}
