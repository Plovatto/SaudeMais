import type { CSSProperties } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuLockKeyhole, LuMailCheck, LuShieldCheck, LuTimerReset, LuUsersRound } from 'react-icons/lu';
import { useInView } from '@hooks/useInView';
import { cx } from '@lib/cx';
import { LANDING_REVEAL_ONCE } from '../landing-motion';
import {
  BAND_CARD_TEXT,
  BAND_CARD_TITLE,
  LANDING_CONTAINER,
  LANDING_SECTION,
  LANDING_SECTION_PAD,
  SECTION_ANCHOR_CLASS,
  sectionTitleId,
} from '../landing-sections';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';
import { TITLE_ACCENT } from './title-accent';

type SafeguardKey = 'roles' | 'email' | 'attempts' | 'connection';

const SAFEGUARDS: readonly { key: SafeguardKey; Icon: IconType }[] = [
  { key: 'roles', Icon: LuUsersRound },
  { key: 'email', Icon: LuMailCheck },
  { key: 'attempts', Icon: LuTimerReset },
  { key: 'connection', Icon: LuShieldCheck },
];

const RINGS = ['inner', 'middle', 'outer'] as const;

function Emblem() {
  const [open, shown] = useInView<HTMLDivElement>(LANDING_REVEAL_ONCE);
  return (
    <div ref={open} aria-hidden data-lp-emblem data-lp-shown={shown ? '' : undefined} className="mt-10 lg:mt-12">
      <span data-lp-emblem-glow />
      {RINGS.map((ring, index) => (
        <span key={ring} data-lp-ring={ring} style={{ '--lp-n': index } as CSSProperties} />
      ))}
      <span data-lp-orbit />
      <span data-lp-core>
        <LuLockKeyhole className="size-11" />
      </span>
    </div>
  );
}

export function SecuritySection() {
  const { t } = useTranslation('landing');
  const reveal = useScrollReveal<HTMLElement>();
  return (
    <section
      ref={reveal}
      id={LANDING_SECTION.security}
      aria-labelledby={sectionTitleId('security')}
      className={cx(SECTION_ANCHOR_CLASS, 'bg-surface px-3 pb-3 sm:px-5 sm:pb-5')}
    >
      <div
        data-lp-band="security"
        className={cx(LANDING_SECTION_PAD, 'rounded-[32px] [--focus:rgb(255_255_255/0.7)] lg:rounded-[44px]')}
      >
        <div className={LANDING_CONTAINER}>
          <SectionIntro
            tone="band"
            centered
            titleId={sectionTitleId('security')}
            title={<Trans t={t} i18nKey="security.title" components={TITLE_ACCENT} />}
            lead={t('security.lead')}
          />
          <Emblem />
          <ul className="mt-12 grid gap-x-8 gap-y-11 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
            {SAFEGUARDS.map(({ key, Icon }) => (
              <li key={key} data-reveal className="flex flex-col items-center gap-4 text-center">
                <span
                  aria-hidden
                  className="grid size-12 place-items-center rounded-full bg-white/[0.05] text-(color:--lp-glow) shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)]"
                >
                  <Icon className="size-5" />
                </span>
                <div className="flex flex-col items-center gap-2">
                  <h3 className={cx(BAND_CARD_TITLE, 'text-lg')}>{t(`security.items.${key}.title`)}</h3>
                  <p className={cx(BAND_CARD_TEXT, 'max-w-[30ch]')}>{t(`security.items.${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
