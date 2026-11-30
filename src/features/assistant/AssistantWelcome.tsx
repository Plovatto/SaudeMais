import type { ParseKeys } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LuCalendarCheck,
  LuCalendarDays,
  LuCircleHelp,
  LuClipboardCheck,
  LuClock,
  LuFileText,
  LuSlidersHorizontal,
  LuUsers,
} from 'react-icons/lu';
import { AssistantMark } from '@components/assistant/AssistantMark';
import type { Role } from '@constants/areas';

export type WelcomeKey = ParseKeys<'assistant'>;

interface Capability {
  key: WelcomeKey;
  icon: ReactNode;
}

const CAPABILITIES: Record<Role, Capability[]> = {
  patient: [
    { key: 'welcome.patient.book', icon: <LuCalendarCheck /> },
    { key: 'welcome.patient.results', icon: <LuFileText /> },
    { key: 'welcome.patient.guide', icon: <LuCircleHelp /> },
  ],
  doctor: [
    { key: 'welcome.doctor.agenda', icon: <LuCalendarDays /> },
    { key: 'welcome.doctor.status', icon: <LuClipboardCheck /> },
    { key: 'welcome.doctor.timeOff', icon: <LuClock /> },
  ],
  admin: [
    { key: 'welcome.admin.users', icon: <LuUsers /> },
    { key: 'welcome.admin.settings', icon: <LuSlidersHorizontal /> },
    { key: 'welcome.admin.guide', icon: <LuCircleHelp /> },
  ],
};

export function AssistantWelcome({ role }: { role: Role }) {
  const { t } = useTranslation('assistant');
  return (
    <div className="motion-safe:animate-rise flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <AssistantMark className="size-11 [&_svg]:size-[22px]" />
        <div className="flex flex-col gap-1">
          <h3 className="text-text text-[1.1875rem] font-[650] tracking-[-0.015em]">
            {t('welcome.heading')}
          </h3>
          <p className="text-text-secondary text-sm leading-relaxed">{t('welcome.intro')}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-text-muted text-xs font-semibold">{t('welcome.canDo')}</p>
        <ul className="flex flex-col gap-2.5">
          {CAPABILITIES[role].map(({ key, icon }) => (
            <li key={key} className="text-text flex items-center gap-3 text-sm">
              <span
                aria-hidden
                className="text-role-text bg-surface-muted grid size-8 shrink-0 place-items-center rounded-[10px] [&_svg]:size-4"
              >
                {icon}
              </span>
              {t(key)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
