import type { ReactNode } from 'react';
import { cx } from '@lib/cx';
import { BAND_MUTED_TEXT, LANDING_TITLE } from '../landing-sections';

type IntroTone = 'page' | 'band';

interface SectionIntroProps {
  titleId: string;
  title: ReactNode;
  lead?: string;
  tone?: IntroTone;
  centered?: boolean;
  className?: string;
}

const toneText: Record<IntroTone, { title: string; lead: string }> = {
  page: { title: 'text-text', lead: 'text-text-secondary' },
  band: { title: 'text-white', lead: BAND_MUTED_TEXT },
};

export function SectionIntro({
  titleId,
  title,
  lead,
  tone = 'page',
  centered = false,
  className,
}: SectionIntroProps) {
  return (
    <div className={cx('flex flex-col gap-6', centered ? 'items-center text-center' : 'items-start', className)}>
      <h2
        id={titleId}
        tabIndex={-1}
        data-reveal
        data-reveal-title
        className={cx(LANDING_TITLE, toneText[tone].title)}
      >
        {title}
      </h2>
      {lead ? (
        <p
          data-reveal
          data-reveal-lead
          className={cx(toneText[tone].lead, 'max-w-[52ch] text-(length:--lp-text-lead) leading-normal text-pretty')}
        >
          {lead}
        </p>
      ) : undefined}
    </div>
  );
}
