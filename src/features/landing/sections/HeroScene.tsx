import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PulseLine } from '@components/layout/PulseLine';
import { SuccessCheck } from '@components/ui';
import { cx } from '@lib/cx';
import { MockDescription } from '../mocks/MockDescription';
import { PatientHomeMock } from '../mocks/PatientHomeMock';
import { PhoneFrame } from '../mocks/PhoneFrame';
import { PushNotice } from '../mocks/PushNotice';

interface HeroCardProps {
  card: 'result' | 'confirmed';
  order: number;
  className?: string;
  children: ReactNode;
}

function HeroCard({ card, order, className, children }: HeroCardProps) {
  return (
    <div data-lp-card={card} style={{ '--lp-n': order } as CSSProperties}>
      <div
        data-lp-surface
        data-theme="dark"
        className={cx('text-text flex items-center gap-3 p-3 pe-4', className)}
      >
        {children}
      </div>
    </div>
  );
}

export function HeroScene() {
  const { t } = useTranslation('landing');
  return (
    <div data-lp-scene className="max-lg:order-first lg:col-span-5">
      <MockDescription label={t('hero.mockLabel')}>
        <div data-lp-stage>
          <div data-lp-ecg>
            <PulseLine loop={false} />
          </div>
          <div data-lp-phone data-role="patient">
            <span data-lp-halo />
            <span data-lp-ripple />
            <div data-lp-in>
              <div data-lp-device>
                <PhoneFrame>
                  <PatientHomeMock />
                </PhoneFrame>
                <span data-lp-sheen />
              </div>
            </div>
            <HeroCard card="result" order={0} className="block">
              <PushNotice title={t('hero.result.title')} body={t('mock.bloodCount')} />
            </HeroCard>
            <HeroCard card="confirmed" order={1} className="w-max">
              <span data-lp-check>
                <SuccessCheck label={t('hero.confirmed.title')} className="size-9" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{t('hero.confirmed.title')}</span>
                <span className="text-text-secondary text-xs tabular-nums">{t('hero.confirmed.when')}</span>
              </span>
            </HeroCard>
          </div>
        </div>
      </MockDescription>
    </div>
  );
}
