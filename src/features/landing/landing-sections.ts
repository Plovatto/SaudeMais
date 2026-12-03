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

export const LANDING_SECTION_PAD = 'py-[clamp(5rem,10vw,9rem)]';

export const sectionTitleId = (section: LandingSection) => `${LANDING_SECTION[section]}-title`;

export function goToSection(section: LandingSection): void {
  const target = document.getElementById(LANDING_SECTION[section]);
  if (!target) return;
  target.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
  target.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}
