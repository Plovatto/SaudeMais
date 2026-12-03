import { cx } from '@lib/cx';
import { LANDING_TITLE } from '../landing-sections';

interface SectionIntroProps {
  titleId: string;
  title: string;
  lead?: string;
  className?: string;
}

export function SectionIntro({ titleId, title, lead, className }: SectionIntroProps) {
  return (
    <div className={cx('flex flex-col items-start gap-5', className)}>
      <h2 id={titleId} tabIndex={-1} data-reveal data-reveal-title className={LANDING_TITLE}>
        {title}
      </h2>
      {lead ? (
        <p
          data-reveal
          data-reveal-lead
          className="text-text-secondary max-w-[56ch] text-(length:--lp-text-lead) leading-normal text-pretty"
        >
          {lead}
        </p>
      ) : undefined}
    </div>
  );
}
