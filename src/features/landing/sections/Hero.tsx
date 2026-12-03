import { Fragment, useState, type CSSProperties, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMonitorSmartphone, LuPause, LuPlay } from 'react-icons/lu';
import { heroMutedText } from '@components/layout/auth-backdrop';
import { PAGE_TITLE_ID, PageTitle } from '@components/layout/PageTitle';
import { usePageVisible } from '@hooks/usePageVisible';
import { cx } from '@lib/cx';
import { LANDING_CONTAINER } from '../landing-sections';
import { HeroBackdrop } from './HeroBackdrop';
import { HeroKeyword } from './HeroKeyword';
import { HeroScene } from './HeroScene';
import { LandingCtaPair } from './LandingCta';
import '../hero-scene.css';

function TitleLine({ text, from }: { text: string; from: number }) {
  return (
    <span className="block">
      {text.split(' ').map((word, index) => (
        <Fragment key={index}>
          {index > 0 ? ' ' : undefined}
          <span data-lp-word className="inline-block" style={{ '--lp-n': from + index } as CSSProperties}>
            {word}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

interface HeroProps {
  endRef: RefObject<HTMLSpanElement | null>;
  entrance: boolean;
  offscreen: boolean;
}

export function Hero({ endRef, entrance, offscreen }: HeroProps) {
  const { t } = useTranslation('landing');
  const visible = usePageVisible();
  const [paused, setPaused] = useState(false);
  const start = t('hero.title.start');
  const motionLabel = t(paused ? 'hero.motion.resume' : 'hero.motion.pause');
  return (
    <section
      aria-labelledby={PAGE_TITLE_ID}
      data-lp-hero={entrance ? 'entrance' : 'still'}
      data-paused={paused || offscreen || !visible ? '' : undefined}
      className="relative isolate overflow-hidden text-white [--focus:rgb(255_255_255/0.7)]"
    >
      <span ref={endRef} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bottom-20" />
      <HeroBackdrop />
      <div
        className={cx(
          LANDING_CONTAINER,
          'relative grid items-center gap-x-6 gap-y-20 pt-32 pb-24 lg:min-h-[max(42rem,min(100svh,64rem))] lg:grid-cols-12 lg:pt-28 lg:pb-20',
        )}
      >
        <div data-lp-copy className="relative z-10 flex flex-col items-start lg:col-span-7">
          <PageTitle className="max-w-none text-(length:--lp-text-hero) leading-[1.02] font-[680] tracking-[-0.04em] text-white lg:text-(length:--lp-text-hero)">
            <HeroKeyword /> <TitleLine text={start} from={0} />{' '}
            <TitleLine text={t('hero.title.end')} from={start.split(' ').length} />
          </PageTitle>
          <p
            data-lp-part="lead"
            className={cx(heroMutedText, 'mt-7 max-w-[40ch] text-(length:--lp-text-lead) leading-normal text-pretty')}
          >
            {t('hero.lead')}
          </p>
          <LandingCtaPair part="cta" className="mt-10" />
          <p data-lp-part="note" className={cx(heroMutedText, 'mt-6 flex items-center gap-2 text-sm')}>
            <LuMonitorSmartphone aria-hidden className="size-4 shrink-0" />
            {t('hero.note')}
          </p>
        </div>
        <HeroScene />
      </div>
      <button
        type="button"
        aria-label={motionLabel}
        title={motionLabel}
        onClick={() => setPaused((current) => !current)}
        className="can-hover:bg-white/10 can-hover:text-white absolute end-3 bottom-3 z-20 grid size-11 place-items-center rounded-full text-white/55 transition-colors duration-(--duration-fast) focus-visible:text-white motion-reduce:hidden lg:end-5 lg:bottom-5"
      >
        {paused ? <LuPlay aria-hidden className="size-4" /> : <LuPause aria-hidden className="size-4" />}
      </button>
    </section>
  );
}
