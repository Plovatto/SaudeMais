import { useRef } from 'react';
import { Controller } from 'react-hook-form';
import { LuPencil, LuPlus, LuTrash2 } from 'react-icons/lu';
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
import { queryKeys } from '@lib/query-keys';
import { announcementMessages } from './catalog-messages';
import { ItemList } from './ItemList';
import { PagedList } from './PagedList';
import { announcementsApi, type Announcement, type AnnouncementStatus } from './settings-api';
import { announcementSchema, type AnnouncementValues } from './settings-schemas';
import { SettingsCard } from './SettingsCard';
import { useCatalogEditor } from './useCatalogEditor';
import { useCatalogForm } from './useCatalogForm';
import { useConfirmedAction } from './useConfirmedAction';

const STATUSES: Record<AnnouncementStatus, { label: string; filter: string; tone: SoftTone }> = {
  active: { label: 'No ar', filter: 'No ar', tone: 'success' },
  scheduled: { label: 'Agendado', filter: 'Agendados', tone: 'info' },
  ended: { label: 'Encerrado', filter: 'Encerrados', tone: 'neutral' },
};

const STATUS_PARAM = 'comunicados';
const PAGE_PARAM = 'pagina-comunicados';

const STATUS_FILTER_OPTIONS: readonly DropdownOption[] = [
  { value: '', label: 'Todos' },
  ...(Object.keys(STATUSES) as AnnouncementStatus[]).map((value) => ({
    value,
    label: STATUSES[value].filter,
  })),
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
  const form = useCatalogForm({
    schema: announcementSchema,
    defaultValues: valuesOf(announcement),
    fields: ['title', 'body', 'severity', 'audienceRoles', 'startsAt', 'endsAt'],
    save: (values) => save(announcement, values),
    invalidate,
    success: announcement ? 'Comunicado atualizado.' : 'Comunicado publicado.',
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
      submitLabel={announcement ? 'Salvar' : 'Publicar'}
      submitDisabled={announcement !== null && !form.formState.isDirty}
    >
      <Input
        label="Título"
        placeholder="Ex.: Manutenção programada"
        autoComplete="off"
        maxLength={80}
        error={errors.title?.message}
        {...form.register('title')}
      />
      <Textarea
        label="Mensagem"
        placeholder="Ex.: O sistema ficará fora do ar no sábado, das 2h às 4h."
        hint="Texto simples, até 500 caracteres. Aparece como foi escrito."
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
            legend="Importância"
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
            legend="Para quem"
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
          label="Início"
          hint="Em branco, entra no ar ao publicar."
          error={errors.startsAt?.message}
          {...form.register('startsAt')}
        />
        <Input
          type="datetime-local"
          label="Fim"
          hint="Em branco, fica no ar até ser apagado."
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
      ? `de ${formatDateTime(startsAt)} até ${formatDateTime(endsAt)}`
      : `a partir de ${formatDateTime(startsAt)}`;
  if (status === 'ended') return endsAt ? `encerrado em ${formatDateTime(endsAt)}` : 'encerrado';
  return endsAt ? `até ${formatDateTime(endsAt)}` : 'sem data para sair';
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
      meta={`${severity.label} · ${audienceText(announcement.audienceRoles)} · ${scheduleText(announcement)}`}
      metaClassName="tabular-nums"
      trailing={
        <span className="flex items-center gap-2 max-sm:basis-full max-sm:ps-[50px]">
          <StatusChip tone={status.tone}>{status.label}</StatusChip>
          <Button
            variant="secondary"
            size="sm"
            icon={<LuPencil />}
            aria-label={`Editar ${announcement.title}`}
            onClick={onEdit}
          >
            Editar
          </Button>
          <Button
            variant="danger-outline"
            size="sm"
            icon={<LuTrash2 />}
            aria-label={`Apagar ${announcement.title}`}
            loading={busy}
            onClick={onDelete}
          >
            Apagar
          </Button>
        </span>
      }
    />
  );
}

export function AnnouncementsSection() {
  const cardRef = useRef<HTMLElement>(null);
  const editor = useCatalogEditor<Announcement>(cardRef);
  const [statusParam, setStatusParam] = useSearchParam(STATUS_PARAM);
  const status = isStatus(statusParam) ? statusParam : undefined;
  const remove = useConfirmedAction<Announcement>({
    keyOf: idOf,
    run: (announcement) => announcementsApi.remove(announcement.id),
    invalidate,
    success: () => 'Comunicado apagado.',
    confirm: (announcement) => ({
      title: announcement ? `Apagar “${announcement.title}”?` : 'Apagar o comunicado?',
      description: 'Ele some na hora para quem o via. Não é possível desfazer.',
      confirmLabel: 'Apagar comunicado',
    }),
    messages: announcementMessages,
  });

  return (
    <SettingsCard
      id="comunicados"
      ref={cardRef}
      title="Comunicados"
      description="Avisos que aparecem no topo do app para os perfis escolhidos."
      action={
        <Dropdown
          compact
          label="Situação dos comunicados"
          labelHidden
          placeholder="Todos"
          options={STATUS_FILTER_OPTIONS}
          value={status ?? ''}
          onChange={(value) => setStatusParam(value, { replace: true, reset: [PAGE_PARAM] })}
        />
      }
    >
      <PagedList
        param={PAGE_PARAM}
        label="Páginas de comunicados"
        queryKey={[...queryKeys.catalog.announcements, status ?? 'all']}
        load={(page, signal) => announcementsApi.list(page, status, signal)}
        messages={announcementMessages}
        footer={
          <Button variant="secondary" size="sm" icon={<LuPlus />} onClick={editor.create}>
            Novo comunicado
          </Button>
        }
      >
        {(items) => (
          <ItemList
            items={items}
            keyOf={idOf}
            empty="Nenhum comunicado por aqui."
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
        (item) => (item ? 'Editar comunicado' : 'Novo comunicado'),
        (item, close) => (
          <AnnouncementForm announcement={item} onDone={close} />
        ),
      )}
      {remove.confirmation}
    </SettingsCard>
  );
}
