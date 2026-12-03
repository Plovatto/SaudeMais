import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuFileSpreadsheet, LuLanguages, LuSmartphone, LuSunMoon, LuUsersRound } from 'react-icons/lu';
import { LANDING_CONTAINER } from '../landing-sections';
import { useScrollReveal } from '../useScrollReveal';

type FactKey = 'roles' | 'languages' | 'themes' | 'install' | 'reports';

const FACTS: readonly { key: FactKey; Icon: IconType }[] = [
  { key: 'roles', Icon: LuUsersRound },
  { key: 'languages', Icon: LuLanguages },
  { key: 'themes', Icon: LuSunMoon },
  { key: 'install', Icon: LuSmartphone },
  { key: 'reports', Icon: LuFileSpreadsheet },
];

export function ProductFacts() {
  const { t } = useTranslation('landing');
  const titleId = useId();
  const reveal = useScrollReveal<HTMLElement>();
  return (
    <section ref={reveal} aria-labelledby={titleId} data-role="patient">
      <div className={LANDING_CONTAINER}>
        <div className="border-border border-y py-10 lg:py-12">
          <h2 id={titleId} className="sr-only">
            {t('facts.title')}
          </h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-7 lg:flex lg:items-center lg:justify-between lg:gap-8">
            {FACTS.map(({ key, Icon }) => (
              <li
                key={key}
                data-reveal
                className="text-text flex items-center gap-3 text-[0.9375rem] leading-snug font-medium max-lg:last:col-span-2"
              >
                <Icon aria-hidden className="text-role-strong size-5 shrink-0" />
                {t(`facts.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
