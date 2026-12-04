import { useRef, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import { detailsReveal, IconSlot } from '@components/ui';
import { cx } from '@lib/cx';
import { LANDING_CARD_TEXT } from '../landing-sections';
import { SectionShell } from './SectionShell';

const QUESTIONS = ['install', 'privacy', 'results', 'medicines', 'reschedule', 'assistant'] as const;

const FAQ_GROUP = 'landing-faq';

export function LandingFaq() {
  const { t } = useTranslation('landing');
  const list = useRef<HTMLUListElement>(null);

  const closeOthers = (event: SyntheticEvent<HTMLDetailsElement>) => {
    const opened = event.currentTarget;
    if (!opened.open) return;
    list.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((item) => {
      if (item !== opened) item.open = false;
    });
  };

  return (
    <SectionShell
      section="faq"
      tone="surface"
      eyebrow={t('faq.eyebrow')}
      title={t('faq.title')}
      lead={t('faq.lead')}
    >
      <ul ref={list} className="border-border border-t">
        {QUESTIONS.map((question) => (
          <li key={question} data-reveal data-motion="slide" className="border-border border-b">
            <details name={FAQ_GROUP} onToggle={closeOthers} className={cx('group', detailsReveal)}>
              <summary className="text-text can-hover:text-role-text flex min-h-18 cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-5 text-[1.0625rem] leading-snug font-semibold tracking-[-0.01em] text-pretty transition-colors duration-(--duration-fast) [&::-webkit-details-marker]:hidden">
                {t(`faq.items.${question}.question`)}
                <IconSlot className="text-text-secondary ring-border group-open:bg-role-soft group-open:text-role-text size-10 shrink-0 justify-center rounded-full text-lg ring-1 transition-[background-color,color,box-shadow] duration-(--duration-base) group-open:ring-transparent">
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
    </SectionShell>
  );
}
