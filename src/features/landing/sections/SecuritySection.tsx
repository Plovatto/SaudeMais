import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuLockKeyhole, LuMailCheck, LuShieldCheck, LuTimerReset, LuUsersRound } from 'react-icons/lu';
import { useInView } from '@hooks/useInView';
import { cx } from '@lib/cx';
import { LANDING_REVEAL_ONCE } from '../landing-motion';
import {
  LANDING_CARD_TEXT,
  LANDING_CARD_TITLE,
  LANDING_CONTAINER,
  LANDING_SECTION,
  LANDING_SECTION_PAD,
  SECTION_ANCHOR_CLASS,
  sectionTitleId,
} from '../landing-sections';
import { MockDescription } from '../mocks/MockDescription';
import { mockCard, mockLabel, mockStage, mockSurface } from '../mocks/mock-styles';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';

type SafeguardKey = 'roles' | 'email' | 'attempts' | 'connection';

const SAFEGUARDS: readonly { key: SafeguardKey; Icon: IconType }[] = [
  { key: 'roles', Icon: LuUsersRound },
  { key: 'email', Icon: LuMailCheck },
  { key: 'attempts', Icon: LuTimerReset },
  { key: 'connection', Icon: LuShieldCheck },
];

const RECORD_LINES = ['allergies', 'problems', 'prescriptions'] as const;

const roleBadge = 'bg-role-soft text-role-strong grid shrink-0 place-items-center';

function Vault() {
  const { t } = useTranslation('landing');
  const [open, shown] = useInView<HTMLDivElement>(LANDING_REVEAL_ONCE);
  return (
    <article className={cx(mockSurface, 'rounded-[28px] p-3')}>
      <MockDescription label={t('security.vault.mockLabel')}>
        <div
          ref={open}
          data-lp-vault
          data-lp-shown={shown ? '' : undefined}
          className={cx(mockStage, 'flex flex-col gap-6 p-[clamp(1.25rem,4vw,2rem)]')}
        >
          <div className="flex items-center gap-3">
            <span data-lp-lock className={cx(roleBadge, 'size-11 rounded-full')}>
              <LuLockKeyhole className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="text-text text-sm font-semibold">{t('security.vault.title')}</span>
              <span className="text-text-secondary text-xs">{t('mock.patient')}</span>
            </span>
          </div>
          <dl className="flex flex-col gap-3">
            {RECORD_LINES.map((line, index) => (
              <div key={line} className={cx(mockCard, 'flex flex-col gap-1 px-4 py-3.5')}>
                <dt className={mockLabel}>{t(`security.vault.${line}.label`)}</dt>
                <dd
                  data-lp-vault-line
                  style={{ '--lp-n': index } as CSSProperties}
                  className="text-text text-[0.9375rem] font-medium tabular-nums"
                >
                  {t(`security.vault.${line}.value`)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </MockDescription>
    </article>
  );
}

export function SecuritySection() {
  const { t } = useTranslation('landing');
  const reveal = useScrollReveal<HTMLElement>();
  return (
    <section
      ref={reveal}
      id={LANDING_SECTION.security}
      aria-labelledby={sectionTitleId('security')}
      data-role="patient"
      className={cx(SECTION_ANCHOR_CLASS, LANDING_SECTION_PAD)}
    >
      <div className={cx(LANDING_CONTAINER, 'grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-x-16')}>
        <div className="lg:col-span-7">
          <SectionIntro
            titleId={sectionTitleId('security')}
            title={t('security.title')}
            lead={t('security.lead')}
          />
          <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:mt-14">
            {SAFEGUARDS.map(({ key, Icon }) => (
              <li key={key} data-reveal className="flex flex-col gap-4">
                <span aria-hidden className={cx(roleBadge, 'rounded-tile size-11')}>
                  <Icon className="size-5" />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className={LANDING_CARD_TITLE}>{t(`security.items.${key}.title`)}</h3>
                  <p className={LANDING_CARD_TEXT}>{t(`security.items.${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div data-reveal className="lg:col-span-5">
          <Vault />
        </div>
      </div>
    </section>
  );
}
