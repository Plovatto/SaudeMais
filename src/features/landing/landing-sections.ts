import { motionAllowed } from '@lib/motion';

export const LANDING_SECTION = {
  features: 'features',
  audiences: 'audiences',
  security: 'security',
  faq: 'faq',
} as const;

export type LandingSection = keyof typeof LANDING_SECTION;

export const LANDING_SECTIONS = Object.keys(LANDING_SECTION) as LandingSection[];

export const SECTION_ANCHOR_CLASS = 'scroll-mt-[88px]';

export const LANDING_CONTAINER = 'mx-auto w-full max-w-[75rem] px-[clamp(1.25rem,4vw,2.5rem)]';

export const LANDING_SECTION_PAD = 'py-[clamp(4.5rem,8vw,7.5rem)]';

export const LANDING_TITLE =
  'text-text max-w-[20ch] text-(length:--lp-text-h2) leading-[1.06] font-[620] tracking-[-0.03em] text-balance focus-visible:outline-none';

export const LANDING_CARD_TITLE = 'text-text text-xl leading-[1.3] font-semibold';

export const LANDING_CARD_TEXT = 'text-text-secondary text-[0.9375rem] leading-normal text-pretty';

export const sectionTitleId = (section: LandingSection) => `${LANDING_SECTION[section]}-title`;

export function goToSection(section: LandingSection): void {
  const target = document.getElementById(LANDING_SECTION[section]);
  if (!target) return;
  target.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
  target.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}
