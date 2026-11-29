import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { PAGE_TITLE_ID, PageTitle } from '@components/layout/PageTitle';
import { pageTitle } from '@components/layout/route-handle';
import { ButtonLink, stagger, SuccessCheck } from '@components/ui';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { useMediaQuery } from '@hooks/useMediaQuery';
import { cx } from '@lib/cx';
import { MOTION_QUERY } from '@lib/motion';

export const GOODBYE_MS = 7000;

export function AccountGoodbye() {
  const { t } = useTranslation('privacy');
  const navigate = useNavigate();
  const login = useLocalizedPath()('/login');
  const title = t('goodbye.title');
  const automatic = useMediaQuery(MOTION_QUERY);
  const [held, setHeld] = useState(false);
  const redirecting = automatic && !held;

  useEffect(() => {
    document.title = pageTitle(title);
  }, [title]);

  useEffect(() => {
    document.getElementById(PAGE_TITLE_ID)?.focus();
  }, []);

  useEffect(() => {
    if (!redirecting) return;
    const timer = setTimeout(() => void navigate(login, { replace: true }), GOODBYE_MS);
    return () => clearTimeout(timer);
  }, [redirecting, navigate, login]);

  return (
    <section
      aria-labelledby={PAGE_TITLE_ID}
      onKeyDown={() => setHeld(true)}
      onPointerDown={() => setHeld(true)}
      className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 py-12 text-center"
    >
      <SuccessCheck label={title} className="size-20" />
      <PageTitle className={stagger(1)}>{title}</PageTitle>
      <p className={cx('text-text-secondary', stagger(2))}>{t('goodbye.body')}</p>
      <p className={cx('text-text-muted text-[0.8125rem]', stagger(3))}>{t('goodbye.email')}</p>
      <div className={cx('flex w-full max-w-60 flex-col items-center gap-4 pt-2', stagger(4))}>
        {redirecting && (
          <>
            <div aria-hidden className="bg-border h-1 w-full overflow-hidden rounded-full">
              <div
                className="bg-role-strong motion-safe:animate-grow-x h-full origin-left"
                style={{ animationDuration: `${GOODBYE_MS}ms`, animationTimingFunction: 'linear' }}
              />
            </div>
            <p className="text-text-secondary text-[0.8125rem]">{t('goodbye.redirect')}</p>
          </>
        )}
        <ButtonLink to={login} replace>
          {t('goodbye.action')}
        </ButtonLink>
      </div>
    </section>
  );
}
