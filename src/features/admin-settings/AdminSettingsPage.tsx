import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { LuCheck, LuSlidersHorizontal } from 'react-icons/lu';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { PageColumn } from '@components/layout/PageColumn';
import { PageHeader } from '@components/layout/PageHeader';
import { Button, CtaBar, ctaButton, Dropdown, stagger, TabPanel, Tabs } from '@components/ui';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { usePresence } from '@hooks/usePresence';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { queryKeys } from '@lib/query-keys';
import { AnnouncementsSection } from './AnnouncementsSection';
import { ClosuresSection } from './ClosuresSection';
import { ExamTypesSection } from './ExamTypesSection';
import { GlossarySection } from './GlossarySection';
import { IntegrationsSection } from './IntegrationsSection';
import { OffersSection } from './OffersSection';
import { PolicySection } from './PolicySection';
import { POLICY_FORM_ID, usePolicySettings } from './usePolicySettings';
import { SpecialtiesSection } from './SpecialtiesSection';
import { UnitsSection } from './UnitsSection';

const BASE = '/admin/configuracoes';
const TABS_ID = 'admin-settings';

const TABS = [
  'agendamento',
  'unidades',
  'catalogo',
  'glossario',
  'integracoes',
  'comunicados',
  'fechamentos',
] as const;

type TabValue = (typeof TABS)[number];

const TAB_OF: Record<string, TabValue> = {
  '': 'agendamento',
  agendamento: 'agendamento',
  politica: 'agendamento',
  medicos: 'agendamento',
  rotinas: 'agendamento',
  retencao: 'agendamento',
  unidades: 'unidades',
  ofertas: 'unidades',
  catalogo: 'catalogo',
  especialidades: 'catalogo',
  exames: 'catalogo',
  glossario: 'glossario',
  integracoes: 'integracoes',
  comunicados: 'comunicados',
  fechamentos: 'fechamentos',
};

export function AdminSettingsPage() {
  const { t } = useTranslation(['adminSettings', 'common']);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const policy = usePolicySettings();
  const saveBar = usePresence(policy.dirty, MOTION_MS.baseExit);
  const section = useParams()['*'] ?? '';
  const tab = Object.hasOwn(TAB_OF, section) ? TAB_OF[section] : undefined;
  const navigate = useNavigate();
  const fromTab = (useLocation().state as { fromTab?: boolean } | null)?.fromTab === true;

  const queryClient = useQueryClient();
  const loading = useIsFetching({ queryKey: queryKeys.catalog.all });
  const scrollPending = useRef(false);

  useEffect(() => {
    const card = section === '' || fromTab ? null : document.getElementById(section);
    if (!card) return;
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'start' });
    scrollPending.current = true;
    const keepPosition = () => {
      scrollPending.current = false;
    };
    const events = ['wheel', 'touchmove', 'keydown'] as const;
    events.forEach((name) => window.addEventListener(name, keepPosition, { once: true, passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, keepPosition));
  }, [section, fromTab]);

  useEffect(() => {
    if (!scrollPending.current || queryClient.isFetching({ queryKey: queryKeys.catalog.all }) > 0) return;
    scrollPending.current = false;
    document.getElementById(section)?.scrollIntoView({ block: 'start' });
  }, [loading, section, queryClient]);

  if (!tab) return <Navigate to={BASE} replace />;

  const save = (label: string, className?: string, leaving = false) => (
    <Button
      type="submit"
      form={POLICY_FORM_ID}
      icon={<LuCheck />}
      loading={policy.submitting}
      loadingLabel={t('page.saving')}
      inert={leaving}
      className={className}
    >
      {label}
    </Button>
  );

  const tabItems = TABS.map((value) => ({ value, label: t(`page.tabs.${value}`) }));
  const showTab = (next: string) =>
    void navigate(next === 'agendamento' ? BASE : `${BASE}/${next}`, {
      replace: true,
      state: { fromTab: true },
    });

  const panel = (value: TabValue, children: ReactNode) => (
    <TabPanel
      tabsId={TABS_ID}
      value={value}
      className={cx('flex flex-col gap-4 focus-visible:outline-none lg:gap-5', tab !== value && 'hidden')}
    >
      {children}
    </TabPanel>
  );

  return (
    <>
      <PageColumn>
        <PageHeader
          title={t('page.title')}
          subtitle={t('page.subtitle')}
          action={
            desktop &&
            saveBar.mounted &&
            save(
              t('page.save'),
              saveBar.leaving ? 'motion-safe:animate-fade-out' : 'motion-safe:animate-pop',
              saveBar.leaving,
            )
          }
        />
        <div className={cx('flex flex-col gap-4 lg:gap-5', stagger(0))}>
          <Dropdown
            label={t('page.tabsLabel')}
            labelHidden
            icon={<LuSlidersHorizontal />}
            placeholder={t('page.tabsLabel')}
            options={tabItems}
            value={tab}
            onChange={showTab}
            className="sm:max-w-xs lg:hidden"
          />
          <Tabs<TabValue>
            id={TABS_ID}
            label={t('page.tabsLabel')}
            variant="line"
            items={tabItems}
            value={tab}
            onValueChange={showTab}
            className="max-lg:hidden"
          />
          {panel('agendamento', <PolicySection policy={policy} />)}
          {panel(
            'unidades',
            <>
              <UnitsSection />
              <OffersSection />
            </>,
          )}
          {panel(
            'catalogo',
            <>
              <SpecialtiesSection />
              <ExamTypesSection />
            </>,
          )}
          {panel('glossario', <GlossarySection />)}
          {panel('integracoes', <IntegrationsSection />)}
          {panel('comunicados', <AnnouncementsSection />)}
          {panel('fechamentos', <ClosuresSection />)}
        </div>
      </PageColumn>
      <CtaBar
        aboveNav
        open={!desktop && policy.dirty}
        icon={<LuSlidersHorizontal />}
        title={t('page.title')}
        sub={t('page.ctaSub')}
      >
        {save(t('common:actions.save'), ctaButton)}
      </CtaBar>
    </>
  );
}
