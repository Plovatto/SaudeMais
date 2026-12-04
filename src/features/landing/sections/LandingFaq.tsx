import { useRef, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import { detailsReveal, IconSlot } from '@components/ui';
import { cx } from '@lib/cx';
import {
  LANDING_CARD_TEXT,
  LANDING_CONTAINER,
  LANDING_SECTION,
  LANDING_SECTION_PAD,
  SECTION_ANCHOR_CLASS,
  sectionTitleId,
} from '../landing-sections';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';

const QUESTIONS = ['install', 'privacy', 'results', 'medicines', 'reschedule', 'assistant'] as const;

const FAQ_GROUP = 'landing-faq';

export function LandingFaq() {
  const { t } = useTranslation('landing');
  const reveal = useScrollReveal<HTMLElement>();
  const list = useRef<HTMLUListElement>(null);

  const closeOthers = (event: SyntheticEvent<HTMLDetailsElement>) => {
    const opened = event.currentTarget;
    if (!opened.open) return;
    list.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((item) => {
      if (item !== opened) item.open = false;
    });
  };

  return (
    <section
      ref={reveal}
      id={LANDING_SECTION.faq}
      aria-labelledby={sectionTitleId('faq')}
      className={cx(SECTION_ANCHOR_CLASS, LANDING_SECTION_PAD, 'bg-surface')}
    >
      <div className={cx(LANDING_CONTAINER, 'grid gap-12 lg:grid-cols-12 lg:gap-x-20')}>
        <SectionIntro
          titleId={sectionTitleId('faq')}
          title={t('faq.title')}
          className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start"
        />
        <ul ref={list} className="border-border border-t lg:col-span-7">
          {QUESTIONS.map((question) => (
            <li key={question} data-reveal className="border-border border-b">
              <details name={FAQ_GROUP} onToggle={closeOthers} className={cx('group', detailsReveal)}>
                <summary className="text-text can-hover:text-role-text flex min-h-20 cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-5 text-lg leading-snug font-semibold tracking-[-0.01em] text-pretty transition-colors duration-(--duration-fast) [&::-webkit-details-marker]:hidden">
                  {t(`faq.items.${question}.question`)}
                  <IconSlot className="text-text-secondary ring-border group-open:bg-role-soft group-open:text-role-strong size-10 shrink-0 justify-center rounded-full text-lg ring-1 transition-[background-color,color,box-shadow] duration-(--duration-base) group-open:ring-transparent">
                    <LuChevronDown className="transition-transform duration-(--duration-base) ease-in-out group-open:rotate-180" />
                  </IconSlot>
                </summary>
                <p className={cx(LANDING_CARD_TEXT, 'max-w-[60ch] pe-16 pb-7 text-base leading-relaxed')}>
                  {t(`faq.items.${question}.answer`)}
                </p>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
