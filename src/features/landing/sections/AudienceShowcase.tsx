import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuBuilding2, LuCheck, LuPause, LuPlay, LuStethoscope, LuUserRound } from 'react-icons/lu';
import { Button, TabPanel, Tabs, TextLink, type TabItem } from '@components/ui';
import type { Role } from '@constants/roles';
import { useInView } from '@hooks/useInView';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { usePageVisible } from '@hooks/usePageVisible';
import { cancelAnimations, cascade, uncascade } from '@lib/cascade';
import { cx } from '@lib/cx';
import { MOTION_QUERY } from '@lib/motion';
import { readSessionFlag, setSessionFlag } from '@lib/session-flag';
import { LANDING_DEMO_VIEW, LANDING_MS } from '../landing-motion';
import {
  LANDING_CONTAINER,
  LANDING_SECTION,
  LANDING_SECTION_PAD,
  SECTION_ANCHOR_CLASS,
  sectionTitleId,
} from '../landing-sections';
import { BrowserFrame } from '../mocks/BrowserFrame';
import { ClinicDashboardMock } from '../mocks/ClinicDashboardMock';
import { DoctorAgendaMock } from '../mocks/DoctorAgendaMock';
import { MockDescription } from '../mocks/MockDescription';
import { PatientHomeMock } from '../mocks/PatientHomeMock';
import { PhoneFrame } from '../mocks/PhoneFrame';
import { useLandingAction } from '../useLandingAction';
import { useScrollReveal } from '../useScrollReveal';
import { SectionIntro } from './SectionIntro';
import { TITLE_ACCENT } from './title-accent';

const TABS_ID = 'audience';

const MANUAL_FLAG = 'saudemais:v1:landing-audience-manual';

const AUDIENCES = ['patient', 'doctor', 'admin'] as const satisfies readonly Role[];

type Audience = (typeof AUDIENCES)[number];

const POINTS = ['first', 'second', 'third'] as const;

const PROGRESS: Keyframe[] = [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }];

interface AudienceView {
  Icon: IconType;
  staff: boolean;
  render: (playing: boolean) => ReactNode;
}

const AUDIENCE_VIEW: Record<Audience, AudienceView> = {
  patient: { Icon: LuUserRound, staff: false, render: () => <PatientHomeMock /> },
  doctor: { Icon: LuStethoscope, staff: true, render: (playing) => <DoctorAgendaMock playing={playing} /> },
  admin: { Icon: LuBuilding2, staff: true, render: () => <ClinicDashboardMock /> },
};

const ignoreAbort = (error: unknown) => {
  if (error instanceof DOMException && error.name === 'AbortError') return;
  throw error;
};

const nextAudience = (audience: Audience): Audience =>
  AUDIENCES[(AUDIENCES.indexOf(audience) + 1) % AUDIENCES.length] ?? audience;

function useSequentialSwap(initial: Audience) {
  const [turn, setTurn] = useState({ audience: initial, round: 0 });
  const screen = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const target = useRef(initial);
  const leaving = useRef(false);

  useLayoutEffect(() => {
    if (turn.round === 0) return;
    const roots = [screen.current, caption.current];
    roots.forEach(cancelAnimations);
    const stops = roots.map((root) => (root ? cascade(root) : undefined));
    return () => stops.forEach((stop) => stop?.());
  }, [turn]);

  const go = useCallback((next: Audience) => {
    target.current = next;
    if (leaving.current) return;
    leaving.current = true;
    const roots = [screen.current, caption.current];
    roots.forEach(cancelAnimations);
    const exits = roots.flatMap((root) => (root ? uncascade(root) : []));
    void Promise.allSettled(exits.map((exit) => exit.finished)).then(() => {
      leaving.current = false;
      setTurn((current) => ({ audience: target.current, round: current.round + 1 }));
    });
  }, []);

  return { shown: turn.audience, go, screen, caption };
}

function useProgressClock(running: boolean, onFinish: () => void) {
  const [bar, setBar] = useState<HTMLSpanElement | null>(null);
  const clock = useRef<Animation | null>(null);
  const finish = useEffectEvent(onFinish);

  useEffect(() => {
    if (!bar || typeof bar.animate !== 'function') return;
    const animation = bar.animate(PROGRESS, {
      duration: LANDING_MS.cycleTabs,
      easing: 'linear',
      fill: 'forwards',
    });
    clock.current = animation;
    animation.finished.then(() => finish(), ignoreAbort);
    return () => {
      clock.current = null;
      animation.cancel();
    };
  }, [bar]);

  useEffect(() => {
    const animation = clock.current;
    if (!animation) return;
    if (!running) animation.pause();
    else if (animation.playState !== 'finished') animation.play();
  }, [bar, running]);

  return setBar;
}

function StaffNote() {
  const { t } = useTranslation('landing');
  const { to, onPointerEnter, onFocus } = useLandingAction('signIn');
  return (
    <p className="text-text-secondary max-w-[44ch] text-sm leading-relaxed text-pretty">
      <Trans
        t={t}
        i18nKey="audiences.staff.text"
        components={{ signIn: <TextLink to={to} onPointerEnter={onPointerEnter} onFocus={onFocus} /> }}
      />
    </p>
  );
}

interface AudienceCaptionProps {
  audience: Audience;
  active: boolean;
  ref?: Ref<HTMLDivElement> | undefined;
}

function AudienceCaption({ audience, active, ref }: AudienceCaptionProps) {
  const { t } = useTranslation('landing');
  return (
    <div
      ref={ref}
      aria-hidden={active ? undefined : true}
      inert={!active}
      className={cx('col-start-1 row-start-1 flex flex-col gap-4', !active && 'invisible')}
    >
      <ul data-cascade className="flex flex-col gap-3.5 lg:flex-row lg:flex-wrap lg:gap-x-8">
        {POINTS.map((point) => (
          <li key={point} className="text-text flex items-start gap-3 text-base leading-snug">
            <span className="bg-role-soft text-role-strong grid size-6 shrink-0 place-items-center rounded-full transition-colors duration-(--duration-slow)">
              <LuCheck aria-hidden className="size-3.5" />
            </span>
            <span className="pt-0.5">{t(`audiences.${audience}.points.${point}`)}</span>
          </li>
        ))}
      </ul>
      {AUDIENCE_VIEW[audience].staff ? <StaffNote /> : undefined}
    </div>
  );
}

export function AudienceShowcase() {
  const { t } = useTranslation('landing');
  const reveal = useScrollReveal<HTMLElement>();
  const [view, inView] = useInView<HTMLDivElement>(LANDING_DEMO_VIEW);
  const visible = usePageVisible();
  const motionOk = useMediaQuery(MOTION_QUERY);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const [selected, setSelected] = useState<Audience>(AUDIENCES[0]);
  const [auto, setAuto] = useState(() => !readSessionFlag(MANUAL_FLAG));
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const { shown, go, screen, caption } = useSequentialSwap(AUDIENCES[0]);
  const autoplay = auto && motionOk;

  const select = (next: Audience) => {
    if (next === selected) return;
    setSelected(next);
    go(next);
  };
  const running = autoplay && inView && visible && !paused && !hovered && !focused;
  const setBar = useProgressClock(running, () => select(nextAudience(selected)));
  const choose = (next: Audience) => {
    if (auto) {
      setSessionFlag(MANUAL_FLAG);
      setAuto(false);
    }
    select(next);
  };
  const leaveFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  const items: TabItem<Audience>[] = AUDIENCES.map((audience) => {
    const { Icon } = AUDIENCE_VIEW[audience];
    return {
      value: audience,
      label: t(`audiences.tabs.${audience}`),
      icon: <Icon />,
      accessory:
        autoplay && audience === selected ? (
          <span
            aria-hidden
            className="bg-role-soft absolute inset-x-4 bottom-1.5 h-[3px] overflow-hidden rounded-full"
          >
            <span
              ref={setBar}
              className="bg-role-strong block h-full origin-left [transform:scaleX(0)] rounded-full"
            />
          </span>
        ) : undefined,
    };
  });
  const mock = AUDIENCE_VIEW[shown].render(motionOk);

  return (
    <section
      ref={reveal}
      id={LANDING_SECTION.audiences}
      aria-labelledby={sectionTitleId('audiences')}
      data-paused={visible ? undefined : ''}
      className={cx(SECTION_ANCHOR_CLASS, LANDING_SECTION_PAD, 'relative isolate overflow-hidden')}
    >
      {AUDIENCES.map((audience) => (
        <span
          key={audience}
          aria-hidden
          data-lp-wash
          data-role={audience}
          className={audience === selected ? 'opacity-100' : 'opacity-0'}
        />
      ))}
      <div className={LANDING_CONTAINER}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <SectionIntro
            titleId={sectionTitleId('audiences')}
            title={<Trans t={t} i18nKey="audiences.title" components={TITLE_ACCENT} />}
            lead={t('audiences.lead')}
          />
          {motionOk ? (
            <Button
              variant="secondary"
              icon={paused ? <LuPlay /> : <LuPause />}
              onClick={() => setPaused((was) => !was)}
              aria-hidden={auto ? undefined : true}
              inert={!auto}
              className={cx('min-h-11 min-w-32', !auto && 'invisible')}
            >
              {t(paused ? 'audiences.resume' : 'audiences.pause')}
            </Button>
          ) : undefined}
        </div>
        <div
          ref={view}
          data-role={selected}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={leaveFocus}
          className="mt-12 flex flex-col gap-10 lg:mt-16 lg:gap-14"
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-center lg:gap-x-14">
            <Tabs
              id={TABS_ID}
              label={t('audiences.tabsLabel')}
              variant="list"
              items={items}
              value={selected}
              onValueChange={choose}
              className="bg-surface-muted/85 ring-border/70 rounded-[22px] p-1.5 shadow-[0_12px_32px_-20px_rgb(16_42_41/0.35)] ring-1"
            />
            <TabPanel tabsId={TABS_ID} value={selected} swap={false} className="grid content-start">
              {AUDIENCES.map((audience) => (
                <AudienceCaption
                  key={audience}
                  audience={audience}
                  active={audience === shown}
                  ref={audience === shown ? caption : undefined}
                />
              ))}
            </TabPanel>
          </div>
          <div data-reveal data-lp-straighten="stage" className="mx-auto w-full max-w-[64rem]">
            <MockDescription label={t(`audiences.${shown}.mockLabel`)}>
              {desktop ? (
                <BrowserFrame
                  role={shown}
                  bodyRef={screen}
                  className="shadow-[0_2px_6px_rgb(16_42_41/0.06),0_48px_110px_-36px_rgb(16_42_41/0.5)]"
                >
                  {mock}
                </BrowserFrame>
              ) : (
                <PhoneFrame className="mx-auto w-[min(18.5rem,100%)]">
                  <div key={shown} ref={screen} data-cascade className="flex min-h-0 flex-1 flex-col">
                    {mock}
                  </div>
                </PhoneFrame>
              )}
            </MockDescription>
          </div>
        </div>
      </div>
    </section>
  );
}
