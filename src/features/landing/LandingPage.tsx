import { useRef } from 'react';
import { MainContent } from '@components/layout/MainContent';
import { useScrolledPast } from '@hooks/useScrolledPast';
import { AudienceJourney } from './sections/AudienceJourney';
import { FeatureGrid } from './sections/FeatureGrid';
import { FinalCta } from './sections/FinalCta';
import { Hero } from './sections/Hero';
import { HowItWorks } from './sections/HowItWorks';
import { LandingFaq } from './sections/LandingFaq';
import { LandingFooter } from './sections/LandingFooter';
import { LandingHeader } from './sections/LandingHeader';
import { SecuritySection } from './sections/SecuritySection';
import './landing-motion.css';
import './landing-sections.css';

export function LandingPage() {
  const heroEnd = useRef<HTMLSpanElement>(null);
  const heroPassed = useScrolledPast(heroEnd);
  return (
    <>
      <LandingHeader scrolled={heroPassed} />
      <MainContent className="overflow-x-clip">
        <Hero endRef={heroEnd} offscreen={heroPassed} />
        <FeatureGrid />
        <AudienceJourney />
        <HowItWorks />
        <SecuritySection />
        <LandingFaq />
        <FinalCta />
      </MainContent>
      <LandingFooter />
    </>
  );
}
