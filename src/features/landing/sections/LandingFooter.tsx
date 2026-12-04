import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LanguageSwitch } from '@components/layout/LanguageSwitch';
import { ThemeToggle } from '@components/layout/ThemeToggle';
import { PUBLIC_PAGE } from '@config/site';
import { useLocalizedPage } from '@hooks/useLocalizedPath';
import { cx } from '@lib/cx';
import { LANDING_REVEAL_END } from '../landing-motion';
import { LANDING_CONTAINER, LANDING_SECTIONS } from '../landing-sections';
import { useLandingAction } from '../useLandingAction';
import { useScrollReveal } from '../useScrollReveal';
import { LandingBrand } from './LandingBrand';
import { SectionAnchor } from './SectionAnchor';

const footerLink =
  'text-text-secondary can-hover:text-text inline-flex min-h-11 items-center text-sm transition-colors duration-(--duration-fast)';

const footerRow = 'flex flex-wrap items-center gap-x-6';

const FOOTER_SECTIONS = LANDING_SECTIONS.filter((section) => section !== 'audiences');

const LEGAL_PAGES = ['terms', 'privacy'] as const;

export function LandingFooter() {
  const { t } = useTranslation('landing');
  const localizePage = useLocalizedPage();
  const signIn = useLandingAction('signIn');
  const signUp = useLandingAction('signUp');
  const reveal = useScrollReveal<HTMLElement>(LANDING_REVEAL_END);
  return (
    <footer ref={reveal} data-theme="dark" className="bg-(color:--lp-ink) text-text">
      <div className={LANDING_CONTAINER}>
        <div className="border-border flex flex-col gap-6 border-t pt-8 pb-6 md:pt-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            <div data-reveal className="flex flex-col gap-1.5">
              <LandingBrand logoClassName="text-(color:--lp-teal)" />
              <p className="text-text-secondary text-sm text-pretty">{t('footer.tagline')}</p>
            </div>
            <nav data-reveal aria-label={t('footer.label')}>
              <ul className="grid grid-cols-3 gap-x-4 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6">
                {FOOTER_SECTIONS.map((section) => (
                  <li key={section} className="flex">
                    <SectionAnchor section={section} className={footerLink} />
                  </li>
                ))}
                <li className="flex">
                  <Link {...signIn} className={footerLink} />
                </li>
                <li className="flex">
                  <Link {...signUp} className={footerLink} />
                </li>
              </ul>
            </nav>
          </div>
          <div data-reveal className="border-border flex flex-wrap items-center gap-x-6 border-t pt-4">
            <p className="text-text-secondary text-sm max-sm:order-2">{t('footer.copyright')}</p>
            <ul className={cx(footerRow, 'max-sm:order-1 max-sm:w-full')}>
              {LEGAL_PAGES.map((page) => (
                <li key={page} className="flex">
                  <Link to={localizePage(PUBLIC_PAGE[page])} className={footerLink}>
                    {t(`footer.${page}`)}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="-me-2 ms-auto flex items-center gap-1 max-sm:order-3">
              <LanguageSwitch />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
