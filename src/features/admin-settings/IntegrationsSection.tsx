import { useRef, useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuKeyRound } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { Button, Input, RadioChips, SettingRow, StatusChip } from '@components/ui';
import { softTones, tile } from '@components/ui/styles';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import { cx } from '@lib/cx';
import { formatDateTime, formatRelative } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { ApiKeyDialog } from './ApiKeyDialog';
import { integrationMessages } from './catalog-messages';
import { ItemList } from './ItemList';
import { PagedList } from './PagedList';
import { integrationsApi, type IntegrationClient } from './settings-api';
import { INTEGRATION_SCOPES, integrationSchema } from './settings-schemas';
import { CardAddButton, SettingsCard } from './SettingsCard';
import { useCatalogEditor } from './useCatalogEditor';
import { useCatalogForm } from './useCatalogForm';
import { useConfirmedAction } from './useConfirmedAction';

const idOf = (client: IntegrationClient) => client.id;

function IntegrationForm({
  onCreated,
  onCancel,
  onSubmittingChange,
}: {
  onCreated: (apiKey: string) => void;
  onCancel: () => void;
  onSubmittingChange: (submitting: boolean) => void;
}) {
  const { t } = useTranslation('adminSettings');
  const form = useCatalogForm({
    schema: integrationSchema,
    defaultValues: { name: '', scope: 'lab' as const },
    fields: ['name', 'scope'],
    save: async (values) => onCreated((await integrationsApi.create(values)).apiKey),
    invalidate: [queryKeys.catalog.integrations],
    success: t('integrations.created'),
    messages: integrationMessages,
  });
  const { errors, isSubmitting } = form.formState;
  useReportSubmitting(isSubmitting, onSubmittingChange);
  return (
    <FormShell
      onSubmit={form.onSubmit}
      alert={form.alert}
      submitting={isSubmitting}
      onCancel={onCancel}
      submitLabel={t('integrations.submit')}
    >
      <Input
        label={t('catalog.name')}
        placeholder={t('integrations.namePlaceholder')}
        hint={t('integrations.nameHint')}
        autoComplete="off"
        error={errors.name?.message}
        {...form.register('name')}
      />
      <Controller
        control={form.control}
        name="scope"
        render={({ field }) => (
          <RadioChips
            legend={t('integrations.scopeLegend')}
            options={INTEGRATION_SCOPES.map((value) => ({ value, label: t(`integrations.scopes.${value}`) }))}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
    </FormShell>
  );
}

const KEY_PREFIXES: Record<IntegrationClient['scope'], string> = { lab: 'slab', signature: 'ssig' };

const separated = "not-last:after:text-text-muted not-last:after:ms-1.5 not-last:after:content-['·']";

function ClientDetails({ client }: { client: IntegrationClient }) {
  const { t } = useTranslation('adminSettings');
  return (
    <span className="flex flex-wrap gap-x-1.5">
      <span className="text-text basis-full font-mono">{`${KEY_PREFIXES[client.scope]}_${client.keyPrefix}_…`}</span>
      <span className={separated}>
        {t('integrations.createdAt', { date: formatDateTime(client.createdAt) })}
      </span>
      {client.revokedAt ? (
        <span className={separated}>
          {t('integrations.revokedAt', { date: formatDateTime(client.revokedAt) })}
        </span>
      ) : (
        <span className={separated}>
          {t('integrations.lastUse')}{' '}
          <span>{client.lastUsedAt ? formatRelative(client.lastUsedAt) : t('integrations.neverUsed')}</span>
        </span>
      )}
    </span>
  );
}

export function IntegrationsSection() {
  const { t } = useTranslation('adminSettings');
  const cardRef = useRef<HTMLElement>(null);
  const editor = useCatalogEditor<null>(cardRef);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const revoke = useConfirmedAction<IntegrationClient>({
    keyOf: idOf,
    run: (client) => integrationsApi.revoke(client.id),
    invalidate: [queryKeys.catalog.integrations],
    success: (client) => t('integrations.revoked', { name: client.name }),
    confirm: (client) => ({
      title: client
        ? t('integrations.confirm.title', { name: client.name })
        : t('integrations.confirm.titleFallback'),
      description: t('integrations.confirm.description'),
      confirmLabel: t('integrations.confirm.confirm'),
    }),
    messages: integrationMessages,
  });

  return (
    <SettingsCard
      id="integracoes"
      ref={cardRef}
      title={t('integrations.title')}
      description={t('integrations.description')}
      action={<CardAddButton label={t('integrations.add')} onClick={editor.create} />}
    >
      <PagedList
        param="pagina-integracoes"
        label={t('integrations.pages')}
        queryKey={queryKeys.catalog.integrations}
        load={integrationsApi.list}
        messages={integrationMessages}
      >
        {(items) => (
          <ItemList
            items={items}
            keyOf={idOf}
            empty={t('integrations.empty')}
            renderItem={(client) => (
              <SettingRow
                className="flex-wrap gap-x-3.5 gap-y-2 px-4 py-3.5 lg:px-5"
                leading={
                  <span aria-hidden className={cx(tile, client.revokedAt && softTones.neutral)}>
                    <LuKeyRound />
                  </span>
                }
                title={
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="min-w-0 break-words">{client.name}</span>
                    <StatusChip tone="info" dot={false}>
                      {t(`integrations.scopes.${client.scope}`)}
                    </StatusChip>
                    <StatusChip tone={client.revokedAt ? 'neutral' : 'success'}>
                      {client.revokedAt ? t('integrations.statusRevoked') : t('integrations.statusActive')}
                    </StatusChip>
                  </span>
                }
                meta={<ClientDetails client={client} />}
                metaClassName="tabular-nums"
                trailing={
                  !client.revokedAt && (
                    <Button
                      variant="danger-outline"
                      size="sm"
                      className="max-sm:ms-[50px] max-sm:w-[calc(100%-50px)]"
                      aria-label={t('integrations.revokeLabel', { name: client.name })}
                      loading={revoke.isBusy(client)}
                      onClick={() => revoke.ask(client)}
                    >
                      {t('integrations.revoke')}
                    </Button>
                  )
                }
              />
            )}
          />
        )}
      </PagedList>
      {editor.panel(
        () => t('integrations.create'),
        (_item, close) => (
          <IntegrationForm
            onCreated={(key) => {
              close();
              setApiKey(key);
            }}
            onCancel={close}
            onSubmittingChange={setCreating}
          />
        ),
        !creating,
      )}
      {revoke.confirmation}
      <ApiKeyDialog apiKey={apiKey} onClose={() => setApiKey(null)} fallbackFocus={cardRef} />
    </SettingsCard>
  );
}
