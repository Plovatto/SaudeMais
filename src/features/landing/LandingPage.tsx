import { useTranslation } from 'react-i18next';
import { Logo } from '@components/layout/Logo';
import { MainContent } from '@components/layout/MainContent';
import { PAGE_TITLE_ID, PageTitle } from '@components/layout/PageTitle';
import { ButtonLink } from '@components/ui';
import { SITE_NAME } from '@config/site';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import './landing-motion.css';

export function LandingPage() {
  const { t } = useTranslation('landing');
  const localize = useLocalizedPath();
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-4">
        <Logo className="text-role-strong w-10" />
        <p className="text-lg font-bold tracking-[-0.02em]">{SITE_NAME}</p>
      </header>
      <MainContent className="max-w-5xl px-4 pb-16">
        <section aria-labelledby={PAGE_TITLE_ID} className="flex flex-col items-start gap-4 py-12">
          <PageTitle>{t('hero.title')}</PageTitle>
          <p className="text-text-secondary max-w-xl">{t('hero.lead')}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={localize('/cadastro')}>{t('hero.signUp')}</ButtonLink>
            <ButtonLink to={localize('/login')} variant="secondary">
              {t('hero.signIn')}
            </ButtonLink>
          </div>
        </section>
      </MainContent>
    </>
  );
}
