import type { ReactNode } from 'react';
import { cx } from '@lib/cx';
import { BAND_MUTED_TEXT, LANDING_TITLE } from '../landing-sections';

type IntroTone = 'page' | 'band';

interface SectionIntroProps {
  titleId: string;
  title: ReactNode;
  eyebrow?: string | undefined;
  lead?: string | undefined;
  tone?: IntroTone;
  centered?: boolean;
  className?: string;
}

const toneText: Record<IntroTone, { eyebrow: string; title: string; lead: string }> = {
  page: { eyebrow: 'text-role-text', title: 'text-text', lead: 'text-text-secondary' },
  band: { eyebrow: 'text-(color:--lp-glow)', title: 'text-white', lead: BAND_MUTED_TEXT },
};

export function SectionIntro({
  titleId,
  title,
  eyebrow,
  lead,
  tone = 'page',
  centered = false,
  className,
}: SectionIntroProps) {
  return (
    <div className={cx('flex flex-col', centered ? 'items-center text-center' : 'items-start', className)}>
      {eyebrow ? (
        <p
          data-reveal
          className={cx('mb-4 text-sm font-semibold tracking-[0.08em] uppercase', toneText[tone].eyebrow)}
        >
          {eyebrow}
        </p>
      ) : undefined}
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
          className={cx(
            toneText[tone].lead,
            'mt-5 max-w-[56ch] text-(length:--lp-text-lead) leading-normal text-pretty',
          )}
        >
          {lead}
        </p>
      ) : undefined}
    </div>
  );
}
