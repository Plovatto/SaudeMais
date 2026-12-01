import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuLanguages, LuPencil, LuPower, LuPowerOff, LuRotateCcw, LuTrash2 } from 'react-icons/lu';
import {
  Button,
  CardAddButton,
  Dropdown,
  type DropdownOption,
  ItemList,
  SearchInput,
  SettingRow,
  StatusChip,
} from '@components/ui';
import { softTones, tile, type SoftTone } from '@components/ui/styles';
import { useSearchDraft } from '@hooks/useSearchDraft';
import { useSearchParam } from '@hooks/useSearchParam';
import { cx } from '@lib/cx';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import { queryKeys } from '@lib/query-keys';
import { glossaryMessages } from './catalog-messages';
import {
  builtInKeyOf,
  canonicalTerm,
  entryTitle,
  GLOSSARY_LANG,
  type GlossaryLanguage,
} from './glossary-entry';
import { GlossaryForm } from './GlossaryForm';
import { PagedList } from './PagedList';
import {
  glossaryApi,
  type GlossaryEntry,
  type GlossaryListParams,
  type GlossaryOrigin,
} from './settings-api';
import { actionRow, rowActions, SettingsCard } from './SettingsCard';
import { useCatalogEditor } from '@hooks/useCatalogEditor';
import { useConfirmedAction } from '@hooks/useConfirmedAction';

const SEARCH_PARAM = 'busca-glossario';
const ORIGIN_PARAM = 'origem-glossario';
const PAGE_PARAM = 'pagina-glossario';
const RESET_ON_FILTER = [PAGE_PARAM];

const ORIGIN_SLUGS = {
  built_in: 'padrao',
  override: 'alterado',
  custom: 'personalizado',
  orphaned: 'sem-padrao',
} as const satisfies Record<GlossaryOrigin, string>;

const ORIGINS = Object.keys(ORIGIN_SLUGS) as GlossaryOrigin[];

const ORIGIN_OPTIONS: readonly DropdownOption[] = [
  liveLabels({ value: '' }, ['label'], () => i18n.t('adminSettings:glossary.allOrigins')),
  ...ORIGINS.map((origin) =>
    liveLabels({ value: ORIGIN_SLUGS[origin] }, ['label'], () =>
      i18n.t(`adminSettings:glossary.origins.${origin}.filter`),
    ),
  ),
];

const originOf = (slug: string) => ORIGINS.find((origin) => ORIGIN_SLUGS[origin] === slug);

type ActionKind = 'disable' | 'enable' | 'remove';

interface GlossaryAction {
  kind: ActionKind;
  entry: GlossaryEntry;
}

const keyOf = (entry: GlossaryEntry) => entry.id ?? entry.builtInKey ?? '';

const actionKey = ({ kind, entry }: GlossaryAction) => `${kind}:${keyOf(entry)}`;

const restores = ({ kind, entry }: GlossaryAction) => kind !== 'disable' && entry.origin === 'override';

const needsConfirm = ({ kind, entry }: GlossaryAction) =>
  kind === 'remove' || (kind === 'disable' && entry.origin === 'override');

function runAction(action: GlossaryAction) {
  const { kind, entry } = action;
  if (entry.id === null) return glossaryApi.create({ ...builtInKeyOf(entry), active: false });
  if (kind === 'disable') return glossaryApi.update(entry.id, { active: false });
  if (kind === 'enable' && !restores(action)) return glossaryApi.update(entry.id, { active: true });
  return glossaryApi.remove(entry.id);
}

function successOf(action: GlossaryAction) {
  if (action.kind !== 'remove') return i18n.t(`adminSettings:glossary.${action.kind}d`);
  return restores(action)
    ? i18n.t('adminSettings:glossary.restored')
    : i18n.t('adminSettings:glossary.deleted');
}

function confirmOf(action: GlossaryAction | null) {
  const term = action ? entryTitle(action.entry) : '';
  const variant = action?.kind === 'disable' ? 'disable' : action && restores(action) ? 'restore' : 'delete';
  return {
    title: i18n.t(`adminSettings:glossary.confirm.${variant}.title`, { term }),
    description: i18n.t(`adminSettings:glossary.confirm.${variant}.description`),
    confirmLabel: i18n.t(`adminSettings:glossary.confirm.${variant}.confirm`),
  };
}

function statusOf({ origin, active }: GlossaryEntry): {
  key: 'active' | 'inactive' | 'ignored';
  tone: SoftTone;
} {
  if (origin === 'orphaned') return { key: 'ignored', tone: 'warning' };
  return active ? { key: 'active', tone: 'success' } : { key: 'inactive', tone: 'neutral' };
}

function TermText({ entry, language }: { entry: GlossaryEntry; language: GlossaryLanguage }) {
  const { t } = useTranslation('adminSettings');
  const term = canonicalTerm(entry, language);
  if (term === undefined) return null;
  return (
    <span className="whitespace-nowrap">
      <span aria-hidden className="me-1.5">
        ·
      </span>
      <span aria-hidden className="text-text-muted me-1 text-xs font-semibold uppercase">
        {language}
      </span>
      <span className="sr-only">
        {t('glossary.languageOf', { language: t(`glossary.languages.${language}`) })}
      </span>
      <span lang={GLOSSARY_LANG[language]}>{term}</span>
    </span>
  );
}

interface GlossaryRowProps {
  entry: GlossaryEntry;
  isBusy: (action: GlossaryAction) => boolean;
  onEdit: () => void;
  onAction: (action: GlossaryAction) => void;
}

function GlossaryRow({ entry, isBusy, onEdit, onAction }: GlossaryRowProps) {
  const { t } = useTranslation('adminSettings');
  const term = entryTitle(entry);
  const status = statusOf(entry);
  const orphaned = entry.origin === 'orphaned';
  const toggle = { kind: entry.active ? ('disable' as const) : ('enable' as const), entry };
  const removal: GlossaryAction = { kind: 'remove', entry };
  const restoring = restores(removal);
  const canRemove = entry.id !== null && !(restoring && !entry.active);

  return (
    <SettingRow
      className={actionRow}
      leading={
        <span aria-hidden className={cx(tile, status.key !== 'active' && softTones.neutral)}>
          <LuLanguages />
        </span>
      }
      title={<span lang={GLOSSARY_LANG.pt}>{term}</span>}
      titleClassName="break-words"
      meta={
        <span className="flex flex-wrap gap-x-1.5">
          <span>{t(`glossary.origins.${entry.origin}.label`)}</span>
          <TermText entry={entry} language="en" />
          <TermText entry={entry} language="es" />
        </span>
      }
      trailing={
        <span className={cx(rowActions, 'flex-wrap')}>
          <StatusChip tone={status.tone}>{t(`glossary.status.${status.key}`)}</StatusChip>
          {!orphaned && (
            <>
              <Button
                variant="secondary"
                size="sm"
                icon={<LuPencil />}
                aria-label={t(entry.id === null ? 'glossary.overrideRowLabel' : 'glossary.editRowLabel', {
                  term,
                })}
                onClick={onEdit}
              >
                {entry.id === null ? t('glossary.overrideRow') : t('glossary.editRow')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={entry.active ? <LuPowerOff /> : <LuPower />}
                aria-label={t(`glossary.${toggle.kind}RowLabel`, { term })}
                loading={isBusy(toggle)}
                onClick={() => onAction(toggle)}
              >
                {t(`glossary.${toggle.kind}Row`)}
              </Button>
            </>
          )}
          {canRemove && (
            <Button
              variant="danger-outline"
              size="sm"
              icon={restoring ? <LuRotateCcw /> : <LuTrash2 />}
              aria-label={t(restoring ? 'glossary.restoreRowLabel' : 'glossary.deleteRowLabel', { term })}
              loading={isBusy(removal)}
              onClick={() => onAction(removal)}
            >
              {restoring ? t('glossary.restoreRow') : t('glossary.deleteRow')}
            </Button>
          )}
        </span>
      }
    />
  );
}

export function GlossarySection() {
  const { t } = useTranslation('adminSettings');
  const cardRef = useRef<HTMLElement>(null);
  const editor = useCatalogEditor<GlossaryEntry>(cardRef);
  const { search, setSearch, searchParam } = useSearchDraft(SEARCH_PARAM, RESET_ON_FILTER);
  const [originParam, setOriginParam] = useSearchParam(ORIGIN_PARAM);
  const origin = originOf(originParam);
  const params: GlossaryListParams = { search: searchParam, origin };
  const action = useConfirmedAction<GlossaryAction>({
    keyOf: actionKey,
    run: runAction,
    invalidate: [queryKeys.catalog.glossary],
    success: successOf,
    confirm: confirmOf,
    messages: glossaryMessages,
  });
  const filtered = searchParam !== '' || origin !== undefined;

  return (
    <SettingsCard
      id="glossario"
      ref={cardRef}
      title={t('glossary.title')}
      description={t('glossary.description')}
      stackActions
      action={
        <>
          <Dropdown
            compact
            label={t('glossary.originLabel')}
            labelHidden
            placeholder={t('glossary.allOrigins')}
            options={ORIGIN_OPTIONS}
            value={origin ? ORIGIN_SLUGS[origin] : ''}
            onChange={(value) => setOriginParam(value, { replace: true, reset: RESET_ON_FILTER })}
          />
          <CardAddButton label={t('glossary.create')} compact onClick={editor.create} />
        </>
      }
    >
      <div className="border-border border-b px-4 py-3 lg:px-5">
        <SearchInput
          label={t('glossary.searchLabel')}
          placeholder={t('glossary.searchPlaceholder')}
          value={search}
          maxLength={120}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <PagedList
        param={PAGE_PARAM}
        label={t('glossary.pages')}
        queryKey={[...queryKeys.catalog.glossary, params]}
        load={(page, signal) => glossaryApi.list(page, params, signal)}
        messages={glossaryMessages}
      >
        {(items) => (
          <ItemList
            items={items}
            keyOf={keyOf}
            empty={filtered ? t('glossary.emptyFiltered') : t('glossary.empty')}
            renderItem={(entry) => (
              <GlossaryRow
                entry={entry}
                isBusy={action.isBusy}
                onEdit={() => editor.edit(entry)}
                onAction={(next) => (needsConfirm(next) ? action.ask(next) : action.run(next))}
              />
            )}
          />
        )}
      </PagedList>
      {editor.panel(
        (item) =>
          item === null
            ? t('glossary.create')
            : item.id === null
              ? t('glossary.override')
              : t('glossary.edit'),
        (item, close) => (
          <GlossaryForm entry={item} onDone={close} />
        ),
      )}
      {action.confirmation}
    </SettingsCard>
  );
}
