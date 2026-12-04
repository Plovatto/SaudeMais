import { useId, type ReactNode } from 'react';
import { cx } from '@lib/cx';
import {
  LANDING_CONTAINER,
  LANDING_INTRO_GAP,
  LANDING_SECTION,
  LANDING_SECTION_PAD,
  LANDING_TONE,
  SECTION_ANCHOR_CLASS,
  sectionTitleId,
  type LandingSection,
  type LandingTone,
} from '../landing-sections';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';

interface SectionShellProps {
  section?: LandingSection;
  tone: LandingTone;
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  children: ReactNode;
}

export function SectionShell({ section, tone, eyebrow, title, lead, children }: SectionShellProps) {
  const reveal = useScrollReveal<HTMLElement>();
  const ownId = useId();
  const titleId = section ? sectionTitleId(section) : ownId;
  return (
    <section
      ref={reveal}
      id={section ? LANDING_SECTION[section] : undefined}
      aria-labelledby={titleId}
      className={cx(section && SECTION_ANCHOR_CLASS, LANDING_SECTION_PAD, LANDING_TONE[tone])}
    >
      <div className={LANDING_CONTAINER}>
        <SectionIntro titleId={titleId} eyebrow={eyebrow} title={title} lead={lead} />
        <div className={LANDING_INTRO_GAP}>{children}</div>
      </div>
    </section>
  );
}
