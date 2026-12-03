import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { PulseLine } from '@components/layout/PulseLine';
import { useInView } from '@hooks/useInView';
import { cx } from '@lib/cx';
import { LANDING_REVEAL_ONCE } from '../landing-motion';
import {
  LANDING_CARD_TEXT,
  LANDING_CARD_TITLE,
  LANDING_CONTAINER,
  LANDING_SECTION_PAD,
} from '../landing-sections';
import { mockSurface } from '../mocks/mock-styles';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';

const STEPS = ['account', 'booking', 'follow'] as const;

const nodeFace = 'grid place-items-center rounded-full';

function StepNode({ number }: { number: number }) {
  return (
    <span
      aria-hidden
      className={cx(
        mockSurface,
        nodeFace,
        'text-text-secondary relative size-12 text-base font-semibold tabular-nums',
      )}
    >
      {number}
      <span data-lp-node className={cx(nodeFace, 'bg-role text-on-role absolute inset-0')}>
        {number}
      </span>
    </span>
  );
}

export function HowItWorks() {
  const { t } = useTranslation('landing');
  const titleId = useId();
  const reveal = useScrollReveal<HTMLElement>();
  const [draw, shown] = useInView<HTMLDivElement>(LANDING_REVEAL_ONCE);
  return (
    <section ref={reveal} aria-labelledby={titleId} className={LANDING_SECTION_PAD}>
      <div className={LANDING_CONTAINER}>
        <SectionIntro titleId={titleId} title={t('steps.title')} />
        <div
          ref={draw}
          data-role="patient"
          data-lp-steps
          data-lp-draw
          data-lp-shown={shown ? '' : undefined}
          className="relative mt-12 grid grid-rows-[repeat(3,auto)] md:grid-cols-3 md:grid-rows-[auto] lg:mt-16"
        >
          <div
            aria-hidden
            data-lp-connector
            className="text-role [container-type:size] pointer-events-none absolute start-6 top-6 -bottom-6 row-[1/3] w-0 md:[container-type:normal] md:start-[calc(100%/6)] md:end-[calc(100%/6)] md:bottom-auto md:col-[1/-1] md:row-1 md:h-0 md:w-auto"
          >
            <PulseLine
              loop={false}
              trace={false}
              className="absolute start-0 top-0 w-[100cqh] origin-left -translate-y-1/2 rotate-90 md:w-full md:rotate-none"
            />
          </div>
          <ol className="row-[1/-1] grid grid-rows-subgrid md:col-[1/-1] md:grid-cols-subgrid">
            {STEPS.map((step, index) => (
              <li
                key={step}
                data-reveal
                className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0 md:grid-cols-1 md:content-start md:justify-items-center md:gap-y-10 md:px-5 md:pb-0 md:text-center"
              >
                <StepNode number={index + 1} />
                <div className="flex flex-col gap-2 pt-2.5 md:items-center md:pt-0">
                  <h3 className={LANDING_CARD_TITLE}>{t(`steps.items.${step}.title`)}</h3>
                  <p className={cx(LANDING_CARD_TEXT, 'max-w-[32ch]')}>{t(`steps.items.${step}.text`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
