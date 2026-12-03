import { cx } from '@lib/cx';
import { sectionTitleId, type LandingSection } from '../landing-sections';

interface SectionIntroProps {
  section: LandingSection;
  title: string;
  lead: string;
  className?: string;
}

export function SectionIntro({ section, title, lead, className }: SectionIntroProps) {
  return (
    <div className={cx('flex flex-col items-start gap-5', className)}>
      <h2
        id={sectionTitleId(section)}
        tabIndex={-1}
        data-reveal
        data-reveal-title
        className="text-text max-w-[20ch] text-(length:--lp-text-h2) leading-[1.06] font-[620] tracking-[-0.03em] text-balance focus-visible:outline-none"
      >
        {title}
      </h2>
      <p
        data-reveal
        data-reveal-lead
        className="text-text-secondary max-w-[56ch] text-(length:--lp-text-lead) leading-normal text-pretty"
      >
        {lead}
      </p>
    </div>
  );
}
