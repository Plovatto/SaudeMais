import { useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMenu } from 'react-icons/lu';
import { LanguageSwitch } from '@components/layout/LanguageSwitch';
import { ThemeToggle } from '@components/layout/ThemeToggle';
import { ButtonLink, Drawer, DrawerBody, DrawerFooter, IconButton } from '@components/ui';
import { cx } from '@lib/cx';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { useScrolledPast } from '@hooks/useScrolledPast';
import { goToSection, LANDING_SECTIONS, type LandingSection } from '../landing-sections';
import { LandingBrand } from './LandingBrand';
import { SectionAnchor } from './SectionAnchor';

const pill = {
  brand:
    'bg-white/8 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] [--focus:rgb(255_255_255/0.7)]',
  default: 'bg-[color-mix(in_srgb,var(--surface)_78%,transparent)] text-text shadow-raised',
};

const logo = { brand: 'text-white', default: 'text-role-strong' };

const anchor = {
  brand: 'text-white/85 can-hover:bg-white/10 can-hover:text-white',
  default: 'text-text-secondary can-hover:bg-surface-strong can-hover:text-text',
};

const signIn = { brand: 'text-white can-hover:bg-white/10', default: '' };

const signUp = { brand: 'bg-white text-role-deep can-hover:bg-white/90', default: '' };

const menuButton = {
  brand:
    'text-white/85 can-hover:bg-white/10 can-hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white',
  default: '',
};

const anchorBase =
  'inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-(--duration-fast)';

const drawerAnchor =
  'text-text can-hover:bg-surface-strong rounded-tile flex min-h-12 items-center px-3 text-lg font-semibold tracking-[-0.01em] transition-colors duration-(--duration-fast)';

interface LandingHeaderProps {
  heroEndRef: RefObject<HTMLElement | null>;
  entrance: boolean;
}

export function LandingHeader({ heroEndRef, entrance }: LandingHeaderProps) {
  const { t } = useTranslation('landing');
  const localize = useLocalizedPath();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const scrolled = useScrolledPast(heroEndRef);
  const tone = scrolled ? 'default' : 'brand';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuNav = useRef<HTMLElement>(null);

  const chooseFromMenu = (section: LandingSection) => {
    const dialog = menuNav.current?.closest('dialog');
    setMenuOpen(false);
    if (!dialog?.open) {
      goToSection(section);
      return;
    }
    dialog.addEventListener('close', () => goToSection(section), { once: true });
  };

  const signInLink = (
    <ButtonLink to={localize('/login')} variant="ghost" className={signIn[tone]}>
      {t('actions.signIn')}
    </ButtonLink>
  );

  return (
    <>
      <header
        data-vt="landing-header"
        data-lp-entrance={entrance ? '' : undefined}
        data-scrolled={scrolled ? '' : undefined}
        className={cx(
          'fixed inset-x-3 top-3 z-30 mx-auto h-14 max-w-[1080px] rounded-full backdrop-blur-lg backdrop-saturate-150 transition-[background-color,box-shadow,color] duration-300 ease-out',
          pill[tone],
        )}
      >
        <div className="flex h-full items-center gap-2 ps-5 pe-1.5">
          <LandingBrand logoClassName={cx('transition-colors duration-300', logo[tone])} />
          {desktop ? (
            <>
              <nav aria-label={t('nav.label')} className="ms-6 flex items-center gap-0.5">
                {LANDING_SECTIONS.map((section) => (
                  <SectionAnchor key={section} section={section} className={cx(anchorBase, anchor[tone])} />
                ))}
              </nav>
              <div className="ms-auto flex items-center gap-1">
                <LanguageSwitch tone={tone} />
                <ThemeToggle tone={tone} />
                <span aria-hidden className="mx-1.5 h-5 w-px bg-current opacity-20" />
                {signInLink}
                <ButtonLink to={localize('/cadastro')} className={signUp[tone]}>
                  {t('actions.signUp')}
                </ButtonLink>
              </div>
            </>
          ) : (
            <div className="ms-auto flex items-center gap-1">
              {signInLink}
              <IconButton
                label={t('nav.openMenu')}
                icon={<LuMenu />}
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                className={menuButton[tone]}
                onClick={() => setMenuOpen(true)}
              />
            </div>
          )}
        </div>
      </header>
      {!desktop && (
        <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title={t('nav.menuTitle')}>
          <DrawerBody>
            <nav ref={menuNav} aria-label={t('nav.label')} className="flex flex-col gap-1">
              {LANDING_SECTIONS.map((section) => (
                <SectionAnchor
                  key={section}
                  section={section}
                  className={drawerAnchor}
                  onSelect={chooseFromMenu}
                />
              ))}
            </nav>
          </DrawerBody>
          <DrawerFooter>
            <div className="flex flex-1 items-center gap-1">
              <LanguageSwitch />
              <ThemeToggle />
            </div>
            <ButtonLink to={localize('/cadastro')} size="lg">
              {t('actions.signUp')}
            </ButtonLink>
          </DrawerFooter>
        </Drawer>
      )}
    </>
  );
}
