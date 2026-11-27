import type { ReactNode } from 'react';
import { Logo } from '@components/layout/Logo';
import { PageTitle } from '@components/layout/PageTitle';
import { APP_NAME } from '@components/layout/route-handle';
import { ThemeToggle } from '@components/layout/ThemeToggle';
import { stagger, staggerChildren, staggerDelay } from '@components/ui';
import { cx } from '@lib/cx';
import { PulseLine } from '@components/layout/PulseLine';
import { FloatingCards } from './AuthShowcase';

export interface AuthArt {
  title: string;
  text: string;
}

export interface AuthScreenProps {
  art: AuthArt;
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  wide?: boolean;
}

const authGradient =
  'bg-[linear-gradient(160deg,#0a5f61_0%,#0d7f82_40%,#17a5a8_75%,#25c3c6_100%)] lg:bg-[linear-gradient(160deg,#06403f_0%,#084f51_45%,#0b6c6f_100%)] dark:bg-(image:--brand-backdrop) dark:lg:bg-(image:--brand-backdrop)';

const blob = 'pointer-events-none absolute -z-10 rounded-full';

const ripple = 'absolute inset-0 max-sm:hidden rounded-full border border-white/50 motion-safe:animate-ripple';

export function AuthScreen({ art, title, subtitle, children, wide = false }: AuthScreenProps) {
  return (
    <div
      className={cx(
        authGradient,
        'relative isolate flex min-h-dvh flex-col overflow-hidden text-white [--focus:#fff] lg:flex-row',
      )}
    >
      <div
        aria-hidden
        className={cx(
          blob,
          'motion-safe:animate-drift-a -start-[15vmax] -top-[20vmax] size-[60vmax] bg-[radial-gradient(circle,rgb(127_240_227/0.4),transparent_65%)] dark:bg-[radial-gradient(circle,rgb(45_212_200/0.38),transparent_65%)]',
        )}
      />
      <div
        aria-hidden
        className={cx(
          blob,
          'motion-safe:animate-drift-b -end-[20vmax] -bottom-[25vmax] size-[70vmax] bg-[radial-gradient(circle,rgb(255_255_255/0.3),transparent_62%)] dark:bg-[radial-gradient(circle,rgb(23_165_168/0.35),transparent_62%)]',
        )}
      />
      <div
        aria-hidden
        className={cx(
          blob,
          'motion-safe:animate-drift-b start-[10vmax] -bottom-[10vmax] size-[45vmax] bg-[radial-gradient(circle,rgb(3_50_52/0.5),transparent_65%)] dark:opacity-40',
        )}
      />
      <div className="lg:[&_button]:!text-text-secondary lg:[&_button]:hover:!bg-surface-strong lg:[&_button]:hover:!text-text lg:[&_button[aria-expanded=true]]:!bg-surface-strong lg:[&_button[aria-expanded=true]]:!text-text absolute end-3 top-3 z-10 lg:end-6 lg:top-6">
        <ThemeToggle tone="brand-until-desktop" />
      </div>
      <div className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col justify-end gap-8 pt-3 sm:justify-center sm:gap-8 sm:px-6 sm:pt-14 sm:pb-8 lg:contents">
        <section className="flex flex-col items-start gap-8 px-6 text-start sm:items-center sm:gap-3 sm:px-0 sm:text-center lg:flex-1 lg:items-start lg:justify-center lg:gap-10 lg:px-16 lg:py-16 lg:text-start xl:px-24">
          <div className={cx('flex flex-row items-center gap-3 sm:flex-col sm:gap-6 lg:flex-row lg:gap-3.5', stagger(0, 'enter'))}>
            <span className="motion-safe:animate-logo-pop relative grid size-11 place-items-center sm:size-20 rounded-full border border-white/30 bg-white/12 shadow-[0_16px_32px_-16px_rgb(2_40_42/0.6)] backdrop-blur-md lg:size-12">
              <span aria-hidden className={ripple} />
              <span aria-hidden className={cx(ripple, '[animation-delay:1.6s]')} />
              <Logo className="w-6 sm:w-11 lg:w-7" />
            </span>
            <p className="text-xl leading-none font-semibold tracking-[-0.03em] sm:text-[1.75rem] lg:text-2xl">
              {APP_NAME}
            </p>
          </div>
          <div className="flex max-w-[460px] flex-col gap-4">
            <p
              className={cx(
                'motion-safe:animate-wipe max-w-[17ch] text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.02em] text-balance text-white sm:max-w-[34ch] sm:text-[0.9375rem] sm:leading-normal sm:font-normal sm:tracking-normal sm:text-white/85 lg:max-w-none lg:text-[2.625rem] lg:leading-[1.1] lg:font-semibold lg:tracking-[-0.02em] lg:text-white',
                staggerDelay(1),
              )}
            >
              {art.title}
            </p>
            <p
              className={cx(
                'hidden text-[1.0625rem] leading-relaxed text-white/80 lg:block',
                stagger(2, 'enter'),
              )}
            >
              {art.text}
            </p>
          </div>
          <div className={cx('hidden w-full max-w-[420px] lg:block', stagger(3, 'enter'))}>
            <PulseLine className="w-full" />
          </div>
          <div className={cx('w-full', stagger(3, 'enter'))}>
            <FloatingCards />
          </div>
        </section>
        <div
          className={cx(
            staggerDelay(1),
            'motion-safe:animate-sheet-up lg:motion-safe:animate-panel bg-surface text-text relative flex w-full min-w-0 flex-1 flex-col rounded-t-[32px] px-6 pt-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] border-t border-white/10 dark:bg-[color-mix(in_oklab,var(--surface)_90%,#0d7f82)] shadow-[0_-24px_48px_-30px_rgb(1_30_31/0.75)] [--focus:var(--role-strong)]',
            'sm:mx-auto sm:max-w-[480px] sm:flex-none sm:justify-center sm:rounded-[28px] sm:px-10 sm:py-12 sm:shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_44px_80px_-36px_rgb(2_40_42/0.7),0_14px_28px_-14px_rgb(2_40_42/0.35)] sm:border-t-0 sm:ring-1 sm:ring-white/50',
            'lg:mx-0 lg:min-h-dvh lg:w-[46%] lg:max-w-none lg:shrink-0 lg:rounded-none lg:py-16 lg:shadow-[-40px_0_90px_-40px_rgb(1_30_31/0.7)] lg:ring-0',
            wide ? 'lg:px-10 xl:px-12' : 'lg:px-14 xl:px-20',
          )}
        >
          <div
            className={cx(
              'mx-auto flex w-full min-w-0 flex-col gap-7 sm:gap-9 lg:max-w-[400px]',
              staggerChildren('rise', 3),
              wide ? 'xl:max-w-[560px] xl:gap-7' : '',
            )}
          >
            <header className="flex flex-col gap-1.5 text-start">
              <PageTitle className="text-[1.875rem] leading-[1.1] font-bold tracking-[-0.03em] sm:text-[2.75rem] sm:font-extrabold sm:tracking-[-0.035em]">
                {title}
              </PageTitle>
              <p className="text-text-secondary text-[0.9375rem]">{subtitle}</p>
            </header>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
