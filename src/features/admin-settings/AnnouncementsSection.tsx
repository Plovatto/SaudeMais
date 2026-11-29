import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Controller } from 'react-hook-form';
import { LuPencil, LuTrash2 } from 'react-icons/lu';
import {
  ANNOUNCEMENT_SEVERITIES,
  AUDIENCE_OPTIONS,
  audienceText,
  SEVERITY_OPTIONS,
} from '@components/announcements/announcement-display';
import { FormShell } from '@components/forms/FormShell';
import {
  Button,
  CheckChips,
  Dropdown,
  type DropdownOption,
  Input,
  RadioChips,
  SettingRow,
  StatusChip,
  Textarea,
} from '@components/ui';
import { softTones, tile, type SoftTone } from '@components/ui/styles';
import { useSearchParam } from '@hooks/useSearchParam';
import type { BodyOf } from '@lib/api/api-fetch';
import { cx } from '@lib/cx';
import { formatDateTime, fromSaoPauloLocal, toSaoPauloLocal } from '@lib/date';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import { queryKeys } from '@lib/query-keys';
import { announcementMessages } from './catalog-messages';
import { ItemList } from './ItemList';
import { PagedList } from './PagedList';
import { announcementsApi, type Announcement, type AnnouncementStatus } from './settings-api';
import { announcementSchema, type AnnouncementValues } from './settings-schemas';
import { CardAddButton, SettingsCard } from './SettingsCard';
import { useCatalogEditor } from './useCatalogEditor';
import { useCatalogForm } from './useCatalogForm';
import { useConfirmedAction } from './useConfirmedAction';

const statusEntry = (status: AnnouncementStatus, tone: SoftTone) =>
  liveLabels({ tone }, ['label', 'filter'] as const, (key) =>
    i18n.t(`adminSettings:announcements.status.${status}.${key}`),
  );

const STATUSES: Record<AnnouncementStatus, { label: string; filter: string; tone: SoftTone }> = {
  active: statusEntry('active', 'success'),
  scheduled: statusEntry('scheduled', 'info'),
  ended: statusEntry('ended', 'neutral'),
};

const STATUS_PARAM = 'comunicados';
const PAGE_PARAM = 'pagina-comunicados';

const STATUS_FILTER_OPTIONS: readonly DropdownOption[] = [
  liveLabels({ value: '' }, ['label'], () => i18n.t('adminSettings:announcements.all')),
  ...(Object.keys(STATUSES) as AnnouncementStatus[]).map((value) =>
    liveLabels({ value }, ['label'], () => STATUSES[value].filter),
  ),
];

const isStatus = (value: string): value is AnnouncementStatus => Object.hasOwn(STATUSES, value);

const idOf = (announcement: Announcement) => announcement.id;

const invalidate = [queryKeys.catalog.announcements, queryKeys.announcements.all];

const localOf = (iso: string | null | undefined) => (iso ? toSaoPauloLocal(iso) : '');

const valuesOf = (announcement: Announcement | null): AnnouncementValues => ({
  title: announcement?.title ?? '',
  body: announcement?.body ?? '',
  severity: announcement?.severity ?? 'info',
  audienceRoles: announcement?.audienceRoles ?? [],
  startsAt: localOf(announcement?.startsAt),
  endsAt: localOf(announcement?.endsAt),
});

type CreateBody = BodyOf<'/api/admin/announcements', 'post'>;
type UpdateBody = BodyOf<'/api/admin/announcements/{id}', 'patch'>;

function createBody({ startsAt, endsAt, ...values }: AnnouncementValues): CreateBody {
  return {
    ...values,
    ...(startsAt && { startsAt: fromSaoPauloLocal(startsAt) }),
    ...(endsAt && { endsAt: fromSaoPauloLocal(endsAt) }),
  };
}

function changesOf(announcement: Announcement, values: AnnouncementValues): UpdateBody {
  const before = valuesOf(announcement);
  const changes: UpdateBody = {};
  if (values.title !== before.title) changes.title = values.title;
  if (values.body !== before.body) changes.body = values.body;
  if (values.severity !== before.severity) changes.severity = values.severity;
  if (values.audienceRoles.join() !== before.audienceRoles.join())
    changes.audienceRoles = values.audienceRoles;
  if (values.startsAt !== before.startsAt)
    changes.startsAt = values.startsAt ? fromSaoPauloLocal(values.startsAt) : new Date().toISOString();
  if (values.endsAt !== before.endsAt)
    changes.endsAt = values.endsAt ? fromSaoPauloLocal(values.endsAt) : null;
  return changes;
}

const save = (announcement: Announcement | null, values: AnnouncementValues) =>
  announcement
    ? announcementsApi.update(announcement.id, changesOf(announcement, values))
    : announcementsApi.create(createBody(values));

function AnnouncementForm({
  announcement,
  onDone,
}: {
  announcement: Announcement | null;
  onDone: () => void;
}) {
  const { t } = useTranslation(['adminSettings', 'common']);
  const form = useCatalogForm({
    schema: announcementSchema,
    defaultValues: valuesOf(announcement),
    fields: ['title', 'body', 'severity', 'audienceRoles', 'startsAt', 'endsAt'],
    save: (values) => save(announcement, values),
    invalidate,
    success: announcement ? t('announcements.updated') : t('announcements.published'),
    messages: announcementMessages,
    onDone,
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormShell
      onSubmit={form.onSubmit}
      alert={form.alert}
      submitting={isSubmitting}
      onCancel={onDone}
      submitLabel={announcement ? t('common:actions.save') : t('announcements.publish')}
      submitDisabled={announcement !== null && !form.formState.isDirty}
    >
      <Input
        label={t('announcements.titleLabel')}
        placeholder={t('announcements.titlePlaceholder')}
        autoComplete="off"
        maxLength={80}
        error={errors.title?.message}
        {...form.register('title')}
      />
      <Textarea
        label={t('announcements.bodyLabel')}
        placeholder={t('announcements.bodyPlaceholder')}
        hint={t('announcements.bodyHint')}
        rows={4}
        maxLength={500}
        error={errors.body?.message}
        {...form.register('body')}
      />
      <Controller
        control={form.control}
        name="severity"
        render={({ field }) => (
          <RadioChips
            legend={t('announcements.severityLegend')}
            options={SEVERITY_OPTIONS}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
      <Controller
        control={form.control}
        name="audienceRoles"
        render={({ field, fieldState }) => (
          <CheckChips
            ref={field.ref}
            legend={t('announcements.audienceLegend')}
            options={AUDIENCE_OPTIONS}
            values={field.value}
            onValuesChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          type="datetime-local"
          label={t('announcements.startsLabel')}
          hint={t('announcements.startsHint')}
          error={errors.startsAt?.message}
          {...form.register('startsAt')}
        />
        <Input
          type="datetime-local"
          label={t('announcements.endsLabel')}
          hint={t('announcements.endsHint')}
          error={errors.endsAt?.message}
          {...form.register('endsAt')}
        />
      </div>
    </FormShell>
  );
}

function scheduleText({ status, startsAt, endsAt }: Announcement): string {
  if (status === 'scheduled')
    return endsAt
      ? i18n.t('adminSettings:announcements.schedule.range', {
          start: formatDateTime(startsAt),
          end: formatDateTime(endsAt),
        })
      : i18n.t('adminSettings:announcements.schedule.from', { start: formatDateTime(startsAt) });
  if (status === 'ended')
    return endsAt
      ? i18n.t('adminSettings:announcements.schedule.endedAt', { end: formatDateTime(endsAt) })
      : i18n.t('adminSettings:announcements.schedule.ended');
  return endsAt
    ? i18n.t('adminSettings:announcements.schedule.until', { end: formatDateTime(endsAt) })
    : i18n.t('adminSettings:announcements.schedule.noEnd');
}

function AnnouncementRow({
  announcement,
  busy,
  onEdit,
  onDelete,
}: {
  announcement: Announcement;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation('adminSettings');
  const severity = ANNOUNCEMENT_SEVERITIES[announcement.severity];
  const status = STATUSES[announcement.status];
  return (
    <SettingRow
      className="flex-wrap gap-x-3.5 gap-y-2 px-4 py-3.5 lg:px-5"
      leading={
        <span
          aria-hidden
          className={cx(tile, softTones[announcement.status === 'ended' ? 'neutral' : severity.tone])}
        >
          <severity.icon />
        </span>
      }
      title={announcement.title}
      titleClassName="break-words"
      meta={t('announcements.meta', {
        severity: severity.label,
        audience: audienceText(announcement.audienceRoles),
        schedule: scheduleText(announcement),
      })}
      metaClassName="tabular-nums"
      trailing={
        <span className="flex items-center gap-2 max-sm:basis-full max-sm:ps-[50px]">
          <StatusChip tone={status.tone}>{status.label}</StatusChip>
          <Button
            variant="secondary"
            size="sm"
            icon={<LuPencil />}
            aria-label={t('announcements.editRowLabel', { title: announcement.title })}
            onClick={onEdit}
          >
            {t('announcements.editRow')}
          </Button>
          <Button
            variant="danger-outline"
            size="sm"
            icon={<LuTrash2 />}
            aria-label={t('announcements.deleteRowLabel', { title: announcement.title })}
            loading={busy}
            onClick={onDelete}
          >
            {t('announcements.deleteRow')}
          </Button>
        </span>
      }
    />
  );
}

export function AnnouncementsSection() {
  const { t } = useTranslation('adminSettings');
  const cardRef = useRef<HTMLElement>(null);
  const editor = useCatalogEditor<Announcement>(cardRef);
  const [statusParam, setStatusParam] = useSearchParam(STATUS_PARAM);
  const status = isStatus(statusParam) ? statusParam : undefined;
  const remove = useConfirmedAction<Announcement>({
    keyOf: idOf,
    run: (announcement) => announcementsApi.remove(announcement.id),
    invalidate,
    success: () => t('announcements.deleted'),
    confirm: (announcement) => ({
      title: announcement
        ? t('announcements.confirm.title', { title: announcement.title })
        : t('announcements.confirm.titleFallback'),
      description: t('announcements.confirm.description'),
      confirmLabel: t('announcements.confirm.confirm'),
    }),
    messages: announcementMessages,
  });

  return (
    <SettingsCard
      id="comunicados"
      ref={cardRef}
      title={t('announcements.title')}
      description={t('announcements.description')}
      action={
        <>
          <Dropdown
            compact
            label={t('announcements.statusLabel')}
            labelHidden
            placeholder={t('announcements.all')}
            options={STATUS_FILTER_OPTIONS}
            value={status ?? ''}
            onChange={(value) => setStatusParam(value, { replace: true, reset: [PAGE_PARAM] })}
          />
          <CardAddButton label={t('announcements.create')} compact onClick={editor.create} />
        </>
      }
    >
      <PagedList
        param={PAGE_PARAM}
        label={t('announcements.pages')}
        queryKey={[...queryKeys.catalog.announcements, status ?? 'all']}
        load={(page, signal) => announcementsApi.list(page, status, signal)}
        messages={announcementMessages}
      >
        {(items) => (
          <ItemList
            items={items}
            keyOf={idOf}
            empty={t('announcements.empty')}
            renderItem={(announcement) => (
              <AnnouncementRow
                announcement={announcement}
                busy={remove.isBusy(announcement)}
                onEdit={() => editor.edit(announcement)}
                onDelete={() => remove.ask(announcement)}
              />
            )}
          />
        )}
      </PagedList>
      {editor.panel(
        (item) => (item ? t('announcements.edit') : t('announcements.create')),
        (item, close) => (
          <AnnouncementForm announcement={item} onDone={close} />
        ),
      )}
      {remove.confirmation}
    </SettingsCard>
  );
}
