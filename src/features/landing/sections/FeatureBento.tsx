import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { useInView } from '@hooks/useInView';
import { useMediaQuery } from '@hooks/useMediaQuery';
import { usePageVisible } from '@hooks/usePageVisible';
import { cx } from '@lib/cx';
import { MOTION_QUERY } from '@lib/motion';
import { LANDING_DEMO_VIEW } from '../landing-motion';
import {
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
import { mockSurface } from '../mocks/mock-styles';
import { useCardTilt } from '../useCardTilt';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';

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
  const tilt = useCardTilt<HTMLDivElement>();
  return (
    <li ref={view} data-reveal data-lp-bento className={cx('flex min-w-0', span)}>
      <div ref={tilt} data-role="patient" className="flex w-full">
        <article data-tilt className={cx(mockSurface, 'relative flex w-full flex-col rounded-[28px] p-3')}>
          <MockDescription
            label={t(`features.${key}.mockLabel`)}
            className={cx(
              'bg-canvas rounded-card relative isolate flex overflow-hidden bg-[radial-gradient(120%_70%_at_50%_0%,var(--role-soft),transparent_70%)]',
              stage,
            )}
          >
            <Demo playing={inView && motionOk} />
          </MockDescription>
          <div className="flex flex-col gap-1.5 px-3 pt-5 pb-3">
            <h3 className="text-text text-xl leading-[1.3] font-semibold">{t(`features.${key}.title`)}</h3>
            <p className="text-text-secondary text-[0.9375rem] leading-normal text-pretty">
              {t(`features.${key}.text`)}
            </p>
          </div>
          <span
            aria-hidden
            data-spotlight="edge"
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
          />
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
      data-paused={visible ? undefined : ''}
      className={cx(SECTION_ANCHOR_CLASS, LANDING_SECTION_PAD)}
    >
      <div className={LANDING_CONTAINER}>
        <SectionIntro section="features" title={t('features.title')} lead={t('features.lead')} />
        <ul className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:mt-16 lg:grid-cols-12 lg:gap-5">
          {FEATURE_CARDS.map((card) => (
            <BentoCard key={card.key} card={card} motionOk={motionOk} />
          ))}
        </ul>
      </div>
    </section>
  );
}
