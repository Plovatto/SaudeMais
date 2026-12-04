import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  LuFileSpreadsheet,
  LuLanguages,
  LuPause,
  LuPlay,
  LuSmartphone,
  LuSunMoon,
  LuUsersRound,
} from 'react-icons/lu';
import { Button } from '@components/ui';
import { useMediaQuery } from '@hooks/useMediaQuery';
import { cx } from '@lib/cx';
import { MOTION_QUERY } from '@lib/motion';
import { LANDING_CONTAINER } from '../landing-sections';
import { useOffscreenPause } from '../useOffscreenPause';

type FactKey = 'roles' | 'languages' | 'themes' | 'install' | 'reports';

const FACTS: readonly { key: FactKey; Icon: IconType }[] = [
  { key: 'roles', Icon: LuUsersRound },
  { key: 'languages', Icon: LuLanguages },
  { key: 'themes', Icon: LuSunMoon },
  { key: 'install', Icon: LuSmartphone },
  { key: 'reports', Icon: LuFileSpreadsheet },
];

function FactList({ copy = false }: { copy?: boolean }) {
  const { t } = useTranslation('landing');
  return (
    <ul aria-hidden={copy ? true : undefined}>
      {FACTS.map(({ key, Icon }) => (
        <li
          key={key}
          className="bg-surface text-text ring-border/80 flex shrink-0 items-center gap-2.5 rounded-full py-3 ps-4 pe-5 text-[0.9375rem] leading-snug font-medium whitespace-nowrap shadow-[0_10px_24px_-18px_rgb(16_42_41/0.4)] ring-1"
        >
          <Icon aria-hidden className="text-role-strong size-5 shrink-0" />
          {t(`facts.${key}`)}
        </li>
      ))}
    </ul>
  );
}

export function ProductFacts() {
  const { t } = useTranslation('landing');
  const titleId = useId();
  const motionOk = useMediaQuery(MOTION_QUERY);
  const [view, offscreen] = useOffscreenPause<HTMLElement>();
  const [stopped, setStopped] = useState(false);
  return (
    <section
      ref={view}
      aria-labelledby={titleId}
      data-role="patient"
      data-paused={stopped || offscreen ? '' : undefined}
      className="py-[clamp(3.5rem,7vw,6rem)]"
    >
      <h2 id={titleId} className="sr-only">
        {t('facts.title')}
      </h2>
      <div data-lp-marquee className={cx('overflow-hidden py-2', !motionOk && LANDING_CONTAINER)}>
        <div data-lp-track>
          <FactList />
          {motionOk ? <FactList copy /> : undefined}
        </div>
      </div>
      {motionOk ? (
        <div className={cx(LANDING_CONTAINER, 'mt-5 flex justify-center')}>
          <Button
            variant="ghost"
            size="sm"
            icon={stopped ? <LuPlay /> : <LuPause />}
            onClick={() => setStopped((was) => !was)}
            className="min-h-11 lg:min-h-11"
          >
            {t(stopped ? 'facts.resume' : 'facts.pause')}
          </Button>
        </div>
      ) : undefined}
    </section>
  );
}
