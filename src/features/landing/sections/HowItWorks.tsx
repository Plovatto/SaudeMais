import { Trans, useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { LANDING_CARD_TEXT, LANDING_CARD_TITLE } from '../landing-sections';
import { SectionShell } from './SectionShell';
import { TITLE_ACCENT } from './title-accent';
import { TRACK_ITEM, TRACK_LIST, TrackSegment } from './Track';

const STEPS = ['account', 'booking', 'follow'] as const;

export function HowItWorks() {
  const { t } = useTranslation('landing');
  return (
    <SectionShell
      tone="surface"
      eyebrow={t('steps.eyebrow')}
      title={<Trans t={t} i18nKey="steps.title" components={TITLE_ACCENT} />}
      lead={t('steps.lead')}
    >
      <ol className={TRACK_LIST}>
        {STEPS.map((step, index) => (
          <li key={step} className={TRACK_ITEM}>
            {index < STEPS.length - 1 ? <TrackSegment /> : undefined}
            <span
              aria-hidden
              data-lp-node
              data-reveal
              data-motion="pop"
              className="bg-role-soft text-role-text ring-surface relative grid size-10 place-items-center rounded-full text-base font-semibold tabular-nums ring-4"
            >
              {index + 1}
            </span>
            <div className="flex flex-col gap-2 pt-2 lg:pt-0">
              <h3 data-reveal className={LANDING_CARD_TITLE}>
                {t(`steps.items.${step}.title`)}
              </h3>
              <p data-reveal className={cx(LANDING_CARD_TEXT, 'max-w-[38ch]')}>
                {t(`steps.items.${step}.text`)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}
