import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { PageColumn } from '@components/layout/PageColumn';
import { PageHeader } from '@components/layout/PageHeader';
import { useAreaRole } from '@components/layout/route-handle';
import { useSignOutConfirm } from '@components/layout/useSignOutConfirm';
import { TabPanel, Tabs } from '@components/ui';
import { areas, TAB_PARAM } from '@constants/areas';
import { useSearchParam } from '@hooks/useSearchParam';
import { useCurrentUser } from '@lib/auth/useSession';
import { returnPathOf } from '@lib/identity-return';
import { AppearanceSection } from './AppearanceSection';
import { ConsentsSection } from './ConsentsSection';
import { DangerZoneSection } from './DangerZoneSection';
import { DataExportSection } from './DataExportSection';
import { EditProfileDrawer } from './EditProfileDrawer';
import { EmailPreferencesSection } from './EmailPreferencesSection';
import { InstallAppSection } from './InstallAppSection';
import { PasswordDrawer } from './PasswordDrawer';
import { PersonalDataSection } from './PersonalDataSection';
import { PushNotificationsSection } from './PushNotificationsSection';
import { ProfileHero } from './ProfileHero';
import { SecuritySection } from './SecuritySection';
import { SessionsSection } from './SessionsSection';

type Panel = 'edit' | 'password' | null;

const TABS_ID = 'profile';

const TABS = [
  { value: 'dados', label: 'personal' },
  { value: 'seguranca', label: 'security' },
  { value: 'preferencias', label: 'preferences' },
  { value: 'privacidade', label: 'privacy' },
] as const;

type TabValue = (typeof TABS)[number]['value'];

const isTab = (value: string): value is TabValue => TABS.some((tab) => tab.value === value);

export function ProfilePage() {
  const { t } = useTranslation(['profile', 'common']);
  const user = useCurrentUser();
  const role = useAreaRole();
  const logout = useSignOutConfirm();
  const navigate = useNavigate();
  const location = useLocation();
  const withIdentity = role === 'patient';
  const [returnTo] = useState(() => (withIdentity ? returnPathOf(location.state) : null));
  const [panel, setPanel] = useState<Panel>(returnTo && !user.identityComplete ? 'edit' : null);
  const close = () => setPanel(null);
  useEffect(() => {
    if (returnPathOf(location.state)) void navigate(location, { replace: true, state: null });
  }, [location, navigate]);
  const Area = areas[role];
  const [tabParam, setTab] = useSearchParam(TAB_PARAM, TABS[0].value);
  const tab = isTab(tabParam) ? tabParam : TABS[0].value;

  return (
    <>
      <PageColumn>
        <PageHeader
          title={t('common:account.profile')}
          subtitle={t('subtitle')}
          back
          backFallback={Area.base}
        />
        <div data-cascade className="flex flex-col gap-4 lg:gap-5">
          <ProfileHero user={user} role={role} onEdit={() => setPanel('edit')} />
          <div data-cascade>
            <Tabs<TabValue>
              id={TABS_ID}
              label={t('tabsLabel')}
              variant="line"
              items={TABS.map(({ value, label }) => ({ value, label: t(`tabs.${label}`) }))}
              value={tab}
              onValueChange={(next) => setTab(next, { replace: true })}
            />
            <TabPanel
              tabsId={TABS_ID}
              value={tab}
              className="mt-4 flex flex-col gap-4 focus-visible:outline-none lg:mt-5 lg:gap-5"
            >
              {tab === 'dados' && (
                <PersonalDataSection
                  user={user}
                  withIdentity={withIdentity}
                  onEdit={() => setPanel('edit')}
                />
              )}
              {tab === 'seguranca' && (
                <>
                  <SecuritySection
                    passwordChangedAt={user.passwordChangedAt}
                    onChangePassword={() => setPanel('password')}
                    onLogout={logout.ask}
                  />
                  <SessionsSection />
                </>
              )}
              {tab === 'preferencias' && (
                <>
                  <EmailPreferencesSection role={role} />
                  <PushNotificationsSection userId={user.id} />
                  <InstallAppSection />
                  <AppearanceSection />
                </>
              )}
              {tab === 'privacidade' && (
                <>
                  <ConsentsSection />
                  <DataExportSection />
                  <DangerZoneSection roles={user.roles} />
                </>
              )}
            </TabPanel>
          </div>
        </div>
      </PageColumn>
      <EditProfileDrawer
        open={panel === 'edit'}
        user={user}
        role={role}
        withIdentity={withIdentity}
        onClose={close}
        onSaved={(updated) => {
          if (returnTo && updated.identityComplete) void navigate(returnTo);
        }}
      />
      <PasswordDrawer open={panel === 'password'} onClose={close} />
      {logout.dialog}
    </>
  );
}
