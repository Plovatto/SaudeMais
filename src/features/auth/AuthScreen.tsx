import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { authBackdrop } from '@components/layout/auth-backdrop';
import { Logo } from '@components/layout/Logo';
import { PAGE_TITLE_ID, PageTitle } from '@components/layout/PageTitle';
import { PulseLine } from '@components/layout/PulseLine';
import { APP_NAME } from '@components/layout/route-handle';
import { InstallAppButton } from '@components/layout/InstallAppButton';
import { LanguageSwitch } from '@components/layout/LanguageSwitch';
import { ThemeToggle } from '@components/layout/ThemeToggle';
import { stagger, staggerDelay } from '@components/ui';
import { cx } from '@lib/cx';
import { useAuthLeaving } from './auth-leave';
import { authFieldMotion, authStagger } from './auth-motion';

export type AuthArt = 'login' | 'register' | 'forgot' | 'reset' | 'confirm' | 'roleSelect' | 'attendance';

export interface AuthScreenProps {
  art: AuthArt;
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
}

const fields = '[--elevation-field:none] [&_div:has(>input:not([type=checkbox]))]:min-h-12';

let leftAt = -Infinity;
let mountedScreens = 0;

export function AuthScreen({ art, title, subtitle, children, wide = false, footer }: AuthScreenProps) {
  const [fresh] = useState(() => mountedScreens === 0 && performance.now() - leftAt > 1200);
  useEffect(() => {
    mountedScreens += 1;
    return () => {
      mountedScreens -= 1;
      leftAt = performance.now();
    };
  }, []);
  const leaving = useAuthLeaving(useLocation().pathname);
  const { t, i18n } = useTranslation('auth');
  const language = i18n.resolvedLanguage;
  const shown = useRef({ title, language });
  useEffect(() => {
    const previous = shown.current;
    shown.current = { title, language };
    if (previous.title === title || previous.language !== language) return;
    document.getElementById(PAGE_TITLE_ID)?.focus();
  }, [title, language]);

  return (
    <div
      inert={leaving !== null}
      className={cx(
        authBackdrop,
        'text-text flex min-h-dvh flex-col bg-fixed [--focus:var(--role-strong)] lg:grid lg:grid-cols-2',
      )}
    >
      <aside
        className={cx(
          fresh && stagger(0, 'enter'),
          'relative isolate flex h-52 shrink-0 flex-col justify-between overflow-hidden px-5 pt-4 pb-12 text-white [--focus:#fff] sm:px-8',
          'lg:sticky lg:top-0 lg:h-dvh lg:py-12 lg:ps-12 lg:pe-[calc(3rem+32px)]',
        )}
      >
        <Logo className="motion-safe:animate-float pointer-events-none absolute -end-8 top-1/2 -z-10 w-48 -translate-y-1/2 text-white/10 lg:-start-36 lg:end-auto lg:w-[36rem]" />
        <div className="flex items-center gap-2.5">
          <Logo className="w-7 lg:w-8" />
          <p className="text-xl leading-none font-semibold tracking-[-0.03em] lg:text-[1.375rem]">
            {APP_NAME}
          </p>
        </div>
        <div className="absolute end-2 top-2 flex gap-1 sm:end-5 lg:end-[calc(2.25rem+32px)] lg:top-9">
          <InstallAppButton tone="brand" />
          <LanguageSwitch tone="brand" />
          <ThemeToggle tone="brand" />
        </div>
        <div data-vt="auth-art" className="flex max-w-[30rem] flex-col gap-4 lg:gap-6">
          <PulseLine className="hidden w-full max-w-[24rem] lg:block" />
          <p
            className={cx(
              fresh && 'motion-safe:animate-wipe',
              'max-w-[22ch] text-[1.0625rem] leading-snug font-medium text-balance lg:max-w-none lg:text-[clamp(2rem,2.9vw,2.75rem)] lg:leading-[1.1] lg:font-semibold lg:tracking-[-0.025em]',
              fresh && staggerDelay(2),
            )}
          >
            {t(`${art}.artTitle`)}
          </p>
          <p
            className={cx(
              'hidden max-w-[42ch] text-[1.0625rem] leading-relaxed text-white/80 lg:block',
              fresh && stagger(3, 'enter'),
            )}
          >
            {t(`${art}.artText`)}
          </p>
        </div>
      </aside>
      <div
        data-vt="auth-sheet"
        className={cx(
          fresh && cx('motion-safe:animate-auth-sheet', staggerDelay(1)),
          'bg-surface relative z-10 -mt-8 flex flex-1 flex-col rounded-t-[32px] px-8 pt-11 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-[0_-16px_36px_-24px_rgb(1_30_31/0.45)] sm:px-10 sm:pt-10 lg:-ms-8 lg:mt-0 lg:min-h-dvh lg:justify-center lg:rounded-s-[36px] lg:rounded-t-none lg:px-12 lg:py-12 lg:shadow-[-20px_0_44px_-28px_rgb(1_30_31/0.5)]',
        )}
      >
        <div
          className={cx(
            'mx-auto flex w-full max-w-[23rem] flex-col gap-6 sm:gap-8',
            footer !== undefined && 'flex-1',
            fields,
            authFieldMotion,
            authStagger(leaving !== null, 1),
            wide && 'xl:max-w-[35rem]',
          )}
        >
          <header className={cx('flex flex-col gap-2 text-start', footer !== undefined && 'lg:mt-auto')}>
            <PageTitle className="text-[1.4375rem] leading-[1.15] font-semibold tracking-[-0.025em] sm:text-[2rem] sm:leading-[1.1] sm:tracking-[-0.03em]">
              {title}
            </PageTitle>
            <p className="text-text-secondary text-[0.9375rem]">{subtitle}</p>
          </header>
          {children}
          {footer !== undefined && <div className="mt-auto">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
