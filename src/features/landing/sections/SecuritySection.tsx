import { Trans, useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuMailCheck, LuShieldCheck, LuTimerReset, LuUsersRound } from 'react-icons/lu';
import { LANDING_CARD_TEXT, LANDING_CARD_TITLE } from '../landing-sections';
import { SectionShell } from './SectionShell';
import { TITLE_ACCENT } from './title-accent';

type SafeguardKey = 'roles' | 'email' | 'attempts' | 'connection';

const SAFEGUARDS: readonly { key: SafeguardKey; Icon: IconType }[] = [
  { key: 'roles', Icon: LuUsersRound },
  { key: 'email', Icon: LuMailCheck },
  { key: 'attempts', Icon: LuTimerReset },
  { key: 'connection', Icon: LuShieldCheck },
];

export function SecuritySection() {
  const { t } = useTranslation('landing');
  return (
    <SectionShell
      section="security"
      tone="muted"
      eyebrow={t('security.eyebrow')}
      title={<Trans t={t} i18nKey="security.title" components={TITLE_ACCENT} />}
      lead={t('security.lead')}
    >
      <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {SAFEGUARDS.map(({ key, Icon }) => (
          <li key={key} data-reveal className="flex flex-col gap-4">
            <span
              aria-hidden
              className="bg-role-soft text-role-text rounded-tile grid size-11 place-items-center"
            >
              <Icon className="size-5" />
            </span>
            <div className="flex flex-col gap-2">
              <h3 className={LANDING_CARD_TITLE}>{t(`security.items.${key}.title`)}</h3>
              <p className={LANDING_CARD_TEXT}>{t(`security.items.${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}
