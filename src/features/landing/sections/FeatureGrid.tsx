import type { ComponentType } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { LANDING_CARD_TEXT, LANDING_CARD_TITLE } from '../landing-sections';
import { AssistantMock } from '../mocks/features/AssistantMock';
import { BookingMock } from '../mocks/features/BookingMock';
import { ChartMock } from '../mocks/features/ChartMock';
import { NoticesMock } from '../mocks/features/NoticesMock';
import { PrescriptionMock } from '../mocks/features/PrescriptionMock';
import { ResultsMock } from '../mocks/features/ResultsMock';
import { MockDescription } from '../mocks/MockDescription';
import { mockStage } from '../mocks/mock-styles';
import { SectionShell } from './SectionShell';
import { TITLE_ACCENT } from './title-accent';

type FeatureKey = 'booking' | 'results' | 'prescription' | 'chart' | 'notices' | 'assistant';

const FEATURES: readonly { key: FeatureKey; Mock: ComponentType }[] = [
  { key: 'booking', Mock: BookingMock },
  { key: 'results', Mock: ResultsMock },
  { key: 'prescription', Mock: PrescriptionMock },
  { key: 'chart', Mock: ChartMock },
  { key: 'notices', Mock: NoticesMock },
  { key: 'assistant', Mock: AssistantMock },
];

export function FeatureGrid() {
  const { t } = useTranslation('landing');
  return (
    <SectionShell
      section="features"
      tone="surface"
      eyebrow={t('features.eyebrow')}
      title={<Trans t={t} i18nKey="features.title" components={TITLE_ACCENT} />}
      lead={t('features.lead')}
    >
      <ul className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {FEATURES.map(({ key, Mock }) => (
          <li key={key} className="flex">
            <article
              data-reveal
              className="border-border bg-surface rounded-sheet flex w-full flex-col overflow-hidden border"
            >
              <MockDescription
                label={t(`features.${key}.mockLabel`)}
                className={cx(
                  mockStage,
                  'border-border @container flex items-center justify-center rounded-none border-b px-4 py-6 md:aspect-[4/3] md:p-5',
                )}
              >
                <Mock />
              </MockDescription>
              <div className="flex flex-col gap-1 px-5 pt-4 pb-5 md:gap-1.5 md:px-6 md:pt-5 md:pb-6">
                <h3 data-reveal className={cx(LANDING_CARD_TITLE, 'text-base md:text-lg')}>
                  {t(`features.${key}.title`)}
                </h3>
                <p data-reveal className={LANDING_CARD_TEXT}>
                  {t(`features.${key}.text`)}
                </p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}
