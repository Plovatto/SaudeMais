import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@components/layout/PageHeader';
import { Button, Card, FormAlert } from '@components/ui';
import { analyticsEnabled } from '@lib/analytics';
import { reopenConsent } from '@lib/consent';
import { formatLongDate } from '@lib/date';
import { DEFAULT_LANGUAGE } from '@lib/i18n';
import { privacyPolicy, termsOfUse, type LegalDocument } from './legal-content';

function LegalPage({ legal, children }: { legal: LegalDocument; children?: ReactNode }) {
  const { t, i18n } = useTranslation(['legal', 'nav']);
  const sections = legal.sections.flatMap((group) => t(group, { returnObjects: true }));
  return (
    <>
      <PageHeader title={t(`nav:${legal.title}`)} back backFallback="/cadastro" />
      <Card className="flex flex-col gap-5">
        <p className="text-text-secondary text-sm">{t('version', { date: formatLongDate(legal.version) })}</p>
        {i18n.resolvedLanguage !== DEFAULT_LANGUAGE && (
          <FormAlert tone="quiet" role="note">
            {t('prevails')}
          </FormAlert>
        )}
        {sections.map((section) => (
          <section key={section.heading} className="flex flex-col gap-2">
            <h2 className="text-text text-base font-semibold">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="text-text-secondary text-sm leading-relaxed">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        {children}
      </Card>
    </>
  );
}

export function TermsPage() {
  return <LegalPage legal={termsOfUse} />;
}

export function PrivacyPage() {
  const { t } = useTranslation('legal');
  if (!analyticsEnabled) return <LegalPage legal={privacyPolicy} />;
  return (
    <LegalPage legal={{ ...privacyPolicy, sections: [...privacyPolicy.sections, 'analytics'] }}>
      <div>
        <Button variant="secondary" onClick={reopenConsent}>
          {t('changeConsent')}
        </Button>
      </div>
    </LegalPage>
  );
}
