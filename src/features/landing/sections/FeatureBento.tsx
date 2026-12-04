import type { ComponentType } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useInView } from '@hooks/useInView';
import { useMediaQuery } from '@hooks/useMediaQuery';
import { usePageVisible } from '@hooks/usePageVisible';
import { cx } from '@lib/cx';
import { MOTION_QUERY } from '@lib/motion';
import { LANDING_DEMO_VIEW } from '../landing-motion';
import {
  BAND_CARD_TEXT,
  BAND_CARD_TITLE,
  LANDING_CONTAINER,
  LANDING_SECTION,
  LANDING_SECTION_PAD,
  SECTION_ANCHOR_CLASS,
  sectionTitleId,
} from '../landing-sections';
import { AssistantDemo } from '../mocks/demos/AssistantDemo';
import { BookingDemo } from '../mocks/demos/BookingDemo';
import { ChartDemo } from '../mocks/demos/ChartDemo';
import { NoticesDemo } from '../mocks/demos/NoticesDemo';
import { PrescriptionDemo } from '../mocks/demos/PrescriptionDemo';
import { ResultsDemo } from '../mocks/demos/ResultsDemo';
import type { DemoProps } from '../mocks/demos/useDemoFrame';
import { MockDescription } from '../mocks/MockDescription';
import { mockStage } from '../mocks/mock-styles';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';
import { TITLE_ACCENT } from './title-accent';

type FeatureKey = 'booking' | 'results' | 'prescription' | 'chart' | 'notices' | 'assistant';

interface FeatureCard {
  key: FeatureKey;
  Demo: ComponentType<DemoProps>;
  span: string;
  stage: string;
}

const COMPACT_STAGE = 'h-[17rem]';

const FEATURE_CARDS: readonly FeatureCard[] = [
  { key: 'booking', Demo: BookingDemo, span: 'md:col-span-2 lg:col-span-7 lg:row-span-2', stage: 'flex-1' },
  { key: 'results', Demo: ResultsDemo, span: 'lg:col-span-5', stage: COMPACT_STAGE },
  { key: 'prescription', Demo: PrescriptionDemo, span: 'lg:col-span-5', stage: COMPACT_STAGE },
  { key: 'chart', Demo: ChartDemo, span: 'lg:col-span-4', stage: COMPACT_STAGE },
  { key: 'notices', Demo: NoticesDemo, span: 'lg:col-span-4', stage: COMPACT_STAGE },
  { key: 'assistant', Demo: AssistantDemo, span: 'md:col-span-2 lg:col-span-4', stage: COMPACT_STAGE },
];

function BentoCard({ card: { key, Demo, span, stage }, motionOk }: { card: FeatureCard; motionOk: boolean }) {
  const { t } = useTranslation('landing');
  const [view, inView] = useInView<HTMLLIElement>(LANDING_DEMO_VIEW);
  return (
    <li ref={view} data-reveal data-lp-straighten className={cx('flex min-w-0', span)}>
      <div data-role="patient" className="flex w-full">
        <article data-lp-panel className="flex w-full flex-col p-2.5">
          <MockDescription
            label={t(`features.${key}.mockLabel`)}
            className={cx(mockStage, 'flex rounded-[18px] shadow-[0_0_0_1px_rgb(0_0_0/0.35)]', stage)}
          >
            <Demo playing={inView && motionOk} />
          </MockDescription>
          <div className="flex flex-col gap-2 px-3.5 pt-6 pb-4">
            <h3 className={BAND_CARD_TITLE}>{t(`features.${key}.title`)}</h3>
            <p className={BAND_CARD_TEXT}>{t(`features.${key}.text`)}</p>
          </div>
        </article>
      </div>
    </li>
  );
}

export function FeatureBento() {
  const { t } = useTranslation('landing');
  const reveal = useScrollReveal<HTMLElement>();
  const visible = usePageVisible();
  const motionOk = useMediaQuery(MOTION_QUERY);
  return (
    <section
      ref={reveal}
      id={LANDING_SECTION.features}
      aria-labelledby={sectionTitleId('features')}
      data-lp-band="features"
      data-paused={visible ? undefined : ''}
      className={cx(SECTION_ANCHOR_CLASS, LANDING_SECTION_PAD, '[--focus:rgb(255_255_255/0.7)]')}
    >
      <span aria-hidden data-lp-glow />
      <div className={LANDING_CONTAINER}>
        <SectionIntro
          tone="band"
          titleId={sectionTitleId('features')}
          title={<Trans t={t} i18nKey="features.title" components={TITLE_ACCENT} />}
          lead={t('features.lead')}
        />
        <ul className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:mt-20 lg:grid-cols-12 lg:gap-5">
          {FEATURE_CARDS.map((card) => (
            <BentoCard key={card.key} card={card} motionOk={motionOk} />
          ))}
        </ul>
      </div>
    </section>
  );
}
