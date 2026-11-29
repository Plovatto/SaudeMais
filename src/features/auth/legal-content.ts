import type { NavKey } from '@constants/areas';

const TERMS_VERSION = '2026-11-13';

export type LegalSection = 'terms' | 'privacy' | 'analytics';

export interface LegalDocument {
  title: NavKey;
  version: string;
  sections: readonly LegalSection[];
}

export const termsOfUse: LegalDocument = {
  title: 'pages.terms',
  version: TERMS_VERSION,
  sections: ['terms'],
};

export const privacyPolicy: LegalDocument = {
  title: 'pages.privacy',
  version: TERMS_VERSION,
  sections: ['privacy'],
};
