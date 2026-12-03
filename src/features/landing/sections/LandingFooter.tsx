import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LanguageSwitch } from '@components/layout/LanguageSwitch';
import { ThemeToggle } from '@components/layout/ThemeToggle';
import { PUBLIC_PAGE } from '@config/site';
import { useLocalizedPage, useLocalizedPath } from '@hooks/useLocalizedPath';
import { LandingBrand } from './LandingBrand';
import { SectionAnchor } from './SectionAnchor';

const footerLink =
  'text-text-secondary can-hover:text-text inline-flex min-h-11 items-center text-sm transition-colors duration-(--duration-fast)';

function FooterColumn({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col [&>li]:flex">{children}</ul>;
}

export function LandingFooter() {
  const { t } = useTranslation('landing');
  const localize = useLocalizedPath();
  const localizePage = useLocalizedPage();
  return (
    <footer className="border-border border-t">
      <div className="mx-auto flex w-full max-w-[75rem] flex-col gap-10 px-[clamp(1.25rem,4vw,2.5rem)] py-12 md:py-16">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="flex max-w-xs flex-col gap-3">
            <LandingBrand logoClassName="text-role-strong" />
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
                <Link to={localize('/login')} className={footerLink}>
                  {t('actions.signIn')}
                </Link>
              </li>
              <li>
                <Link to={localize('/cadastro')} className={footerLink}>
                  {t('actions.signUp')}
                </Link>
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
    </footer>
  );
}
