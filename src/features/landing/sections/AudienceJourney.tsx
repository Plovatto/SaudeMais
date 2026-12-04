import type { ComponentType, CSSProperties } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuBuilding2, LuStethoscope, LuUserRound } from 'react-icons/lu';
import type { Role } from '@constants/roles';
import { cx } from '@lib/cx';
import { LANDING_CARD_TEXT } from '../landing-sections';
import { ClinicViewMock } from '../mocks/journey/ClinicViewMock';
import { DoctorViewMock } from '../mocks/journey/DoctorViewMock';
import { PatientViewMock } from '../mocks/journey/PatientViewMock';
import { MockDescription } from '../mocks/MockDescription';
import { mockStage } from '../mocks/mock-styles';
import { useOffscreenPause } from '../useOffscreenPause';
import { SectionShell } from './SectionShell';
import { TITLE_ACCENT } from './title-accent';
import { TRACK_ITEM, TRACK_LIST, TrackSegment } from './Track';

interface View {
  role: Role;
  Icon: IconType;
  Mock: ComponentType;
}

const VIEWS: readonly View[] = [
  { role: 'patient', Icon: LuUserRound, Mock: PatientViewMock },
  { role: 'doctor', Icon: LuStethoscope, Mock: DoctorViewMock },
  { role: 'admin', Icon: LuBuilding2, Mock: ClinicViewMock },
];

export function AudienceJourney() {
  const { t } = useTranslation('landing');
  const [view, paused] = useOffscreenPause<HTMLOListElement>();
  return (
    <SectionShell
      section="audiences"
      tone="muted"
      eyebrow={t('audiences.eyebrow')}
      title={<Trans t={t} i18nKey="audiences.title" components={TITLE_ACCENT} />}
      lead={t('audiences.lead')}
    >
      <ol ref={view} data-lp-journey data-paused={paused ? '' : undefined} className={TRACK_LIST}>
        {VIEWS.map(({ role, Icon, Mock }, index) => (
          <li
            key={role}
            data-role={role}
            style={{ '--lp-n': index } as CSSProperties}
            className={TRACK_ITEM}
          >
            {index < VIEWS.length - 1 ? (
              <TrackSegment>
                <span data-lp-journey-dot />
              </TrackSegment>
            ) : undefined}
            <h3
              data-reveal
              data-motion="pop"
              className="bg-surface ring-border text-text relative col-span-2 inline-flex h-10 items-center gap-2 origin-left justify-self-start rounded-full ps-1 pe-4 text-sm font-semibold ring-1 lg:col-span-1"
            >
              <span className="bg-role-soft text-role-text grid size-8 place-items-center rounded-full">
                <Icon aria-hidden className="size-4" />
              </span>
              {t(`audiences.roles.${role}`)}
            </h3>
            <div
              data-reveal
              className={cx(
                'col-start-2 mt-4 flex max-w-[32rem] lg:col-start-1 lg:mt-0 lg:max-w-none',
                index === 1 && 'lg:mt-8',
              )}
            >
              <div
                data-lp-journey-card
                className="border-border bg-surface rounded-sheet relative flex w-full overflow-hidden border"
              >
                <MockDescription
                  label={t(`audiences.${role}.mockLabel`)}
                  className={cx(
                    mockStage,
                    'flex w-full items-center justify-center rounded-none px-4 py-6 lg:min-h-[15rem] lg:p-5',
                  )}
                >
                  <Mock />
                </MockDescription>
                <span aria-hidden data-lp-journey-ring />
              </div>
            </div>
            <p
              data-reveal
              className={cx(LANDING_CARD_TEXT, 'col-start-2 mt-4 max-w-[32rem] lg:col-start-1 lg:mt-0')}
            >
              {t(`audiences.${role}.caption`)}
            </p>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}
