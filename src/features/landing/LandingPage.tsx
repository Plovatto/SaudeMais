import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MainContent } from '@components/layout/MainContent';
import { LANDING_ENTRANCE_KEY } from './landing-motion';
import {
  LANDING_SECTION,
  LANDING_SECTIONS,
  SECTION_ANCHOR_CLASS,
  sectionTitleId,
  type LandingSection,
} from './landing-sections';
import { AudienceShowcase } from './sections/AudienceShowcase';
import { FeatureBento } from './sections/FeatureBento';
import { Hero } from './sections/Hero';
import { HowItWorks } from './sections/HowItWorks';
import { LandingFooter } from './sections/LandingFooter';
import { LandingHeader } from './sections/LandingHeader';
import { ProductFacts } from './sections/ProductFacts';
import { SecuritySection } from './sections/SecuritySection';
import { useEntranceOnce } from './useEntranceOnce';
import './landing-motion.css';

const BUILT_SECTIONS: readonly LandingSection[] = ['features', 'audiences', 'security'];

const PENDING_SECTIONS = LANDING_SECTIONS.filter((section) => !BUILT_SECTIONS.includes(section));

export function LandingPage() {
  const { t } = useTranslation('landing');
  const entrance = useEntranceOnce(LANDING_ENTRANCE_KEY);
  const heroEnd = useRef<HTMLSpanElement>(null);
  return (
    <>
      <LandingHeader heroEndRef={heroEnd} entrance={entrance} />
      <MainContent className="pb-16">
        <Hero endRef={heroEnd} entrance={entrance} />
        <FeatureBento />
        <AudienceShowcase />
        <HowItWorks />
        <SecuritySection />
        <ProductFacts />
        <div className="mx-auto max-w-5xl px-4">
          {PENDING_SECTIONS.map((section) => (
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
        </div>
      </MainContent>
      <LandingFooter />
    </>
  );
}
