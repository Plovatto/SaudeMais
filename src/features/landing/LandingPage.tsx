import { useRef } from 'react';
import { MainContent } from '@components/layout/MainContent';
import { useScrolledPast } from '@hooks/useScrolledPast';
import { LANDING_ENTRANCE_KEY } from './landing-motion';
import { AudienceShowcase } from './sections/AudienceShowcase';
import { FeatureBento } from './sections/FeatureBento';
import { FinalCta } from './sections/FinalCta';
import { Hero } from './sections/Hero';
import { HowItWorks } from './sections/HowItWorks';
import { LandingFaq } from './sections/LandingFaq';
import { LandingFooter } from './sections/LandingFooter';
import { LandingHeader } from './sections/LandingHeader';
import { ProductFacts } from './sections/ProductFacts';
import { SecuritySection } from './sections/SecuritySection';
import { useEntranceOnce } from './useEntranceOnce';
import './landing-motion.css';
import './landing-sections.css';

export function LandingPage() {
  const entrance = useEntranceOnce(LANDING_ENTRANCE_KEY);
  const heroEnd = useRef<HTMLSpanElement>(null);
  const heroPassed = useScrolledPast(heroEnd);
  return (
    <>
      <LandingHeader scrolled={heroPassed} entrance={entrance} />
      <MainContent className="overflow-x-clip">
        <Hero endRef={heroEnd} entrance={entrance} offscreen={heroPassed} />
        <FeatureBento />
        <AudienceShowcase />
        <HowItWorks />
        <SecuritySection />
        <ProductFacts />
        <LandingFaq />
        <FinalCta />
      </MainContent>
      <LandingFooter />
    </>
  );
}
