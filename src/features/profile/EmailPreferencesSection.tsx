import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { QueryError, SectionCard, SettingRow, Skeleton, Swap, Switch, useToast } from '@components/ui';
import { errorMessage } from '@lib/messages/errors';
import { queryKeys } from '@lib/query-keys';
import { listEmailPreferences, updateEmailPreference, type EmailPreference } from './profile-api';

function setPreference(queryClient: QueryClient, changed: EmailPreference) {
  queryClient.setQueryData<EmailPreference[]>(queryKeys.emailPreferences, (items) =>
    items?.map((item) => (item.topic === changed.topic ? changed : item)),
  );
}

function PreferenceRow({
  preference,
  onChange,
}: {
  preference: EmailPreference;
  onChange: (enabled: boolean) => void;
}) {
  const { t } = useTranslation('profile');
  const title = t(`emailPreferences.topics.${preference.topic}.title`);
  const description = t(`emailPreferences.topics.${preference.topic}.description`);
  return (
    <SettingRow
      as="li"
      className="border-border gap-4 py-3.5 not-first:border-t"
      title={title}
      meta={description}
      trailing={<Switch checked={preference.enabled} onCheckedChange={onChange} label={title} labelHidden />}
    />
  );
}

export function EmailPreferencesSection({ role }: { role: EmailPreference['role'] }) {
  const { t } = useTranslation('profile');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const query = useQuery({
    queryKey: queryKeys.emailPreferences,
    queryFn: ({ signal }) => listEmailPreferences(signal),
  });
  const mutation = useMutation({
    mutationKey: queryKeys.emailPreferences,
    mutationFn: updateEmailPreference,
    onMutate: async (changed) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.emailPreferences });
      const previous = queryClient
        .getQueryData<EmailPreference[]>(queryKeys.emailPreferences)
        ?.find((item) => item.topic === changed.topic);
      setPreference(queryClient, changed);
      return previous;
    },
    onError: (error, _changed, previous) => {
      if (previous) setPreference(queryClient, previous);
      show({ message: errorMessage(error), tone: 'danger' });
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: queryKeys.emailPreferences }) === 1)
        return queryClient.invalidateQueries({ queryKey: queryKeys.emailPreferences });
    },
  });
  const items = query.data?.filter((item) => item.role === role);

  const state = query.isError && !items ? 'error' : items ? 'ready' : 'loading';

  return (
    <SectionCard title={t('emailPreferences.title')} className="lg:flex-1" aria-busy={query.isPending}>
      <Swap state={state}>
        {query.isError && !items ? (
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        ) : items ? (
          <ul className="-my-2 flex flex-col">
            {items.map((item) => (
              <PreferenceRow
                key={item.topic}
                preference={item}
                onChange={(enabled) => mutation.mutate({ ...item, enabled })}
              />
            ))}
          </ul>
        ) : (
          <Skeleton className="h-32" />
        )}
      </Swap>
    </SectionCard>
  );
}
