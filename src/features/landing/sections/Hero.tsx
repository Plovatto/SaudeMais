import type { AnimationEvent, RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMonitorSmartphone } from 'react-icons/lu';
import { heroBackdrop, heroMutedText } from '@components/layout/auth-backdrop';
import { Logo } from '@components/layout/Logo';
import { PAGE_TITLE_ID, PageTitle } from '@components/layout/PageTitle';
import { PulseLine } from '@components/layout/PulseLine';
import { SuccessCheck } from '@components/ui';
import { SITE_NAME } from '@config/site';
import { usePageVisible } from '@hooks/usePageVisible';
import { cx } from '@lib/cx';
import { MockDescription } from '../mocks/MockDescription';
import { PatientHomeMock } from '../mocks/PatientHomeMock';
import { PhoneFrame } from '../mocks/PhoneFrame';
import { LANDING_CONTAINER } from '../landing-sections';
import { useCardTilt } from '../useCardTilt';
import { LandingCta } from './LandingCta';

const floatingCard =
  'bg-surface text-text absolute flex gap-3 rounded-[1.25rem] p-3 pe-4 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_24px_48px_-16px_rgb(0_0_0/0.5)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.1),0_24px_48px_-16px_rgb(0_0_0/0.5),inset_0_0_0_1px_rgb(255_255_255/0.08)]';

const heroCta = 'min-h-12 w-full sm:w-auto';

const settle = (event: AnimationEvent<HTMLElement>) => {
  if (event.target === event.currentTarget) event.currentTarget.dataset.lpSettled = '';
};

interface HeroProps {
  endRef: RefObject<HTMLSpanElement | null>;
  entrance: boolean;
}

export function Hero({ endRef, entrance }: HeroProps) {
  const { t } = useTranslation('landing');
  const visible = usePageVisible();
  const tilt = useCardTilt<HTMLDivElement>();
  return (
    <section
      aria-labelledby={PAGE_TITLE_ID}
      data-lp-hero={entrance ? 'entrance' : 'still'}
      data-paused={visible ? undefined : ''}
      className={cx(heroBackdrop, 'relative isolate overflow-hidden text-white [--focus:rgb(255_255_255/0.7)]')}
    >
      <span ref={endRef} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bottom-20" />
      <span aria-hidden data-lp-grain className="pointer-events-none absolute inset-0 -z-5" />
      <div
        className={cx(
          LANDING_CONTAINER,
          'grid items-center gap-x-8 gap-y-16 pt-32 pb-24 lg:min-h-[min(100svh,60rem)] lg:grid-cols-12 lg:pt-36',
        )}
      >
        <div className="flex flex-col items-start lg:col-span-6">
          <PageTitle className="text-(length:--lp-text-h1) leading-[1.02] font-[650] tracking-[-0.035em] text-white lg:text-(length:--lp-text-h1)">
            <span data-lp-part="title" className="block lg:whitespace-nowrap">
              {t('hero.title.start')}
            </span>{' '}
            <span data-lp-part="title" className="block lg:whitespace-nowrap">
              {t('hero.title.end')}
            </span>
          </PageTitle>
          <p
            data-lp-part="lead"
            className={cx(
              heroMutedText,
              'mt-6 max-w-[56ch] text-(length:--lp-text-lead) leading-normal text-pretty',
            )}
          >
            {t('hero.lead')}
          </p>
          <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <LandingCta
              action="signUp"
              tone="brand"
              size="lg"
              data-lp-part="cta"
              className={cx(heroCta, 'shadow-[0_1px_2px_rgb(0_0_0/0.12),0_12px_28px_-10px_rgb(0_0_0/0.5)]')}
            />
            <LandingCta
              action="signIn"
              tone="brand"
              size="lg"
              data-lp-part="cta"
              className={cx(
                heroCta,
                'can-hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.6)] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.4)]',
              )}
            />
          </div>
          <p data-lp-part="note" className={cx(heroMutedText, 'mt-5 flex items-center gap-2 text-sm')}>
            <LuMonitorSmartphone aria-hidden className="size-4 shrink-0" />
            {t('hero.note')}
          </p>
        </div>
        <div
          data-role="patient"
          className="relative mx-auto w-[86%] max-w-[21rem] lg:col-span-6 lg:w-[19rem] lg:max-w-none"
        >
          <span
            aria-hidden
            data-lp-part="glow"
            className="pointer-events-none absolute -inset-x-[55%] -inset-y-[22%] -z-10 bg-[radial-gradient(closest-side,rgb(33_191_194/0.28),transparent)]"
          />
          <div
            aria-hidden
            data-lp-part="ecg"
            className="pointer-events-none absolute -start-[122%] top-[70%] -z-5 w-[260%] -translate-y-1/2"
          >
            <PulseLine loop={false} className="w-full" />
          </div>
          <MockDescription label={t('hero.mockLabel')} className="relative">
            <div data-lp-part="device" onAnimationEnd={settle}>
              <div ref={tilt} data-tilt className="perspective-[1600px]">
                <PhoneFrame className="lg:-rotate-y-6">
                  <PatientHomeMock />
                </PhoneFrame>
              </div>
            </div>
            <div
              data-lp-part="card-a"
              onAnimationEnd={settle}
              className={cx(
                floatingCard,
                'bottom-[9%] -start-[6%] w-max items-center lg:top-[37%] lg:bottom-auto lg:-start-[24%]',
              )}
            >
              <span data-lp-check>
                <SuccessCheck label={t('hero.confirmed.title')} className="size-10" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{t('hero.confirmed.title')}</span>
                <span className="text-text-secondary text-xs tabular-nums">{t('hero.confirmed.when')}</span>
              </span>
            </div>
            <div
              data-lp-part="card-b"
              onAnimationEnd={settle}
              className={cx(floatingCard, 'top-[7%] -end-[6%] w-[15.5rem] items-start lg:top-[9%] lg:-end-[22%]')}
            >
              <span className="bg-role-strong text-on-role grid size-9 shrink-0 place-items-center rounded-[0.625rem]">
                <Logo className="w-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-text-secondary flex items-center justify-between gap-2 text-[0.6875rem]">
                  <span className="font-semibold tracking-[0.04em] uppercase">{SITE_NAME}</span>
                  <span>{t('hero.result.time')}</span>
                </span>
                <span className="text-sm font-semibold">{t('hero.result.title')}</span>
                <span className="text-text-secondary truncate text-xs">{t('mock.bloodCount')}</span>
              </span>
            </div>
          </MockDescription>
        </div>
      </div>
    </section>
  );
}
