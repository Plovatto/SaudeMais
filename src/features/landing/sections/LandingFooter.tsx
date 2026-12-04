import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LanguageSwitch } from '@components/layout/LanguageSwitch';
import { ThemeToggle } from '@components/layout/ThemeToggle';
import { PUBLIC_PAGE } from '@config/site';
import { useLocalizedPage } from '@hooks/useLocalizedPath';
import { LANDING_CONTAINER } from '../landing-sections';
import { useLandingAction } from '../useLandingAction';
import { LandingBrand } from './LandingBrand';
import { SectionAnchor } from './SectionAnchor';

const footerLink =
  'text-text-secondary can-hover:text-text inline-flex min-h-11 items-center text-sm transition-colors duration-(--duration-fast)';

function FooterColumn({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col [&>li]:flex">{children}</ul>;
}

export function LandingFooter() {
  const { t } = useTranslation('landing');
  const localizePage = useLocalizedPage();
  const signIn = useLandingAction('signIn');
  const signUp = useLandingAction('signUp');
  return (
    <footer data-theme="dark" className="bg-(color:--lp-ink) text-text">
      <div className={LANDING_CONTAINER}>
        <div className="border-border flex flex-col gap-10 border-t py-12 md:py-16">
          <div className="flex flex-col gap-10 md:flex-row md:justify-between">
            <div className="flex max-w-xs flex-col gap-3">
              <LandingBrand logoClassName="text-(color:--lp-teal)" />
              <p className="text-text-secondary text-sm text-pretty">{t('footer.tagline')}</p>
            </div>
            <nav aria-label={t('footer.label')} className="grid grid-cols-2 gap-x-14 gap-y-4 sm:grid-cols-3">
              <FooterColumn>
                <li>
                  <SectionAnchor section="features" className={footerLink} />
                </li>
                <li>
                  <SectionAnchor section="security" className={footerLink} />
                </li>
                <li>
                  <SectionAnchor section="faq" className={footerLink} />
                </li>
              </FooterColumn>
              <FooterColumn>
                <li>
                  <Link {...signIn} className={footerLink} />
                </li>
                <li>
                  <Link {...signUp} className={footerLink} />
                </li>
              </FooterColumn>
              <FooterColumn>
                <li>
                  <Link to={localizePage(PUBLIC_PAGE.terms)} className={footerLink}>
                    {t('footer.terms')}
                  </Link>
                </li>
                <li>
                  <Link to={localizePage(PUBLIC_PAGE.privacy)} className={footerLink}>
                    {t('footer.privacy')}
                  </Link>
                </li>
              </FooterColumn>
            </nav>
          </div>
          <div className="border-border flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-6">
            <p className="text-text-secondary text-sm">{t('footer.copyright')}</p>
            <div className="flex items-center gap-1">
              <LanguageSwitch />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
