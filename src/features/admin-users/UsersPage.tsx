import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPlus, LuSearchX, LuUsers } from 'react-icons/lu';
import { PagedResults } from '@components/bookings/PagedResults';
import { PageHeader } from '@components/layout/PageHeader';
import {
  AnimatedList,
  Button,
  Card,
  FilterBar,
  EmptyState,
  SearchInput,
  TabPanel,
  Tabs,
} from '@components/ui';
import { NEW_USER, USER_PARAM } from '@constants/admin-users';
import { RESET_PAGE } from '@hooks/usePageParam';
import { useSearchDraft } from '@hooks/useSearchDraft';
import { scrollFadeClass, useScrollFade } from '@hooks/useScrollFade';
import { useSearchParam } from '@hooks/useSearchParam';
import { useTabbedList } from '@hooks/useTabbedList';
import { useCurrentUser } from '@lib/auth/useSession';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import { queryKeys } from '@lib/query-keys';
import { UserPanel } from './UserPanel';
import { UserRow } from './UserRow';
import {
  usersApi,
  type AdminUser,
  type UserListParams,
  type UserRoleFilter,
  type UserStatusFilter,
} from './users-api';

type FilterKey =
  | 'tabs.all'
  | 'tabs.patients'
  | 'tabs.doctors'
  | 'tabs.admins'
  | `situations.${'all' | 'active' | 'inactive'}`;

const filterOption = <
  Value extends string,
  const Extra extends { role: UserRoleFilter } | { status: UserStatusFilter },
>(
  value: Value,
  key: FilterKey,
  extra: Extra,
) => liveLabels({ value, ...extra }, ['label'], () => i18n.t(`adminUsers:list.filters.${key}`));

const ROLE_TABS = [
  filterOption('todos', 'tabs.all', { role: '' }),
  filterOption('pacientes', 'tabs.patients', { role: 'patient' }),
  filterOption('medicos', 'tabs.doctors', { role: 'doctor' }),
  filterOption('administradores', 'tabs.admins', { role: 'admin' }),
] as const;

const STATUS_OPTIONS = [
  filterOption('todos', 'situations.all', { status: '' }),
  filterOption('ativos', 'situations.active', { status: 'active' }),
  filterOption('inativos', 'situations.inactive', { status: 'inactive' }),
] as const;

type RoleTab = (typeof ROLE_TABS)[number]['value'];

const TABS_ID = 'admin-users';

export function UsersPage() {
  const { t } = useTranslation('adminUsers');
  const currentUser = useCurrentUser();
  const results = useRef<HTMLParagraphElement>(null);
  const tabsScroller = useRef<HTMLDivElement>(null);
  const tabsFade = useScrollFade(tabsScroller);
  const { search, setSearch, searchParam } = useSearchDraft('busca');
  const [statusParam, setStatusParam] = useSearchParam('situacao', 'todos');
  const [, setUserParam] = useSearchParam(USER_PARAM);
  const statusOption = STATUS_OPTIONS.find((option) => option.value === statusParam) ?? STATUS_OPTIONS[0];
  const list = useTabbedList(
    ROLE_TABS,
    ({ role }, page) => {
      const params: UserListParams = { page, search: searchParam, role, status: statusOption.status };
      return {
        queryKey: queryKeys.adminUsers.list(params),
        queryFn: (signal: AbortSignal) => usersApi.list(params, signal),
      };
    },
    [],
    'perfil',
  );
  const openUser = (user: AdminUser) => setUserParam(user.id);
  const filtered = searchParam !== '' || list.tab.role !== '' || statusOption.status !== '';

  return (
    <>
      <PageHeader
        title={t('list.title')}
        subtitle={t('list.subtitle')}
        action={
          <Button icon={<LuPlus />} aria-haspopup="dialog" onClick={() => setUserParam(NEW_USER)}>
            {t('list.newUser')}
          </Button>
        }
      />
      <div ref={tabsScroller} data-fade={tabsFade} className={`overflow-x-auto ${scrollFadeClass}`}>
        <Tabs<RoleTab>
          id={TABS_ID}
          label={t('list.filters.roleLabel')}
          variant="line"
          items={ROLE_TABS}
          value={list.tab.value}
          onValueChange={list.selectTab}
          className="w-max min-w-full"
        />
      </div>
      <TabPanel tabsId={TABS_ID} value={list.tab.value} className="mt-4 flex flex-col gap-3">
        <Card data-cascade className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center lg:p-4">
          <SearchInput
            label={t('list.search.label')}
            placeholder={t('list.search.placeholder')}
            value={search}
            maxLength={120}
            onChange={(event) => setSearch(event.target.value)}
            className="sm:flex-1"
          />
          <FilterBar
            onClear={() => setStatusParam(STATUS_OPTIONS[0].value, RESET_PAGE)}
            filters={[
              {
                key: 'situacao',
                label: t('list.filters.situationLabel'),
                options: STATUS_OPTIONS,
                value: statusOption.value,
                all: STATUS_OPTIONS[0].value,
                onChange: (value) => setStatusParam(value, RESET_PAGE),
              },
            ]}
          />
        </Card>
        <PagedResults<AdminUser>
          bare
          listLabel={t('list.listLabel')}
          list={list}
          viewKey={[list.tab.value, searchParam, statusOption.value].join('|')}
          found={(total) => t('list.found', { count: total })}
          resultsRef={results}
          empty={
            <Card>
              <EmptyState
                icon={filtered ? <LuSearchX /> : <LuUsers />}
                title={t(filtered ? 'list.empty.filteredTitle' : 'list.empty.title')}
                description={t(filtered ? 'list.empty.filteredDescription' : 'list.empty.description')}
              />
            </Card>
          }
        >
          {(items) => (
            <AnimatedList
              appear={false}
              items={items}
              getKey={(user) => user.id}
              renderItem={(user) => (
                <UserRow user={user} isSelf={user.id === currentUser.id} onOpen={openUser} />
              )}
              className="divide-border divide-y"
            />
          )}
        </PagedResults>
      </TabPanel>
      <UserPanel fallbackFocus={results} />
    </>
  );
}
