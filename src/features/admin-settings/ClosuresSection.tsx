import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarPlus, LuTrash2 } from 'react-icons/lu';
import { CLOSURE_KIND_DISPLAY, closurePeriod } from '@components/closures/closure-display';
import {
  Button,
  CardAddButton,
  Dropdown,
  type DropdownOption,
  ItemList,
  SettingRow,
  StatusChip,
} from '@components/ui';
import { softTones, tile } from '@components/ui/styles';
import { useSearchParam } from '@hooks/useSearchParam';
import { useToday } from '@hooks/useToday';
import { cx } from '@lib/cx';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import { queryKeys } from '@lib/query-keys';
import { closureMessages } from './catalog-messages';
import { ClosureForm } from './ClosureForm';
import { HolidaysImport } from './HolidaysImport';
import { PagedList } from './PagedList';
import { closuresApi, type Closure, type ClosureWhen } from './settings-api';
import { actionRow, rowActions, SettingsCard } from './SettingsCard';
import { useCatalogEditor } from '@hooks/useCatalogEditor';
import { useConfirmedAction } from '@hooks/useConfirmedAction';

const WHEN_PARAM = 'fechamentos';
const PAGE_PARAM = 'pagina-fechamentos';

const WHENS = ['upcoming', 'past'] as const satisfies readonly ClosureWhen[];

const WHEN_OPTIONS: readonly DropdownOption[] = WHENS.map((value) =>
  liveLabels({ value }, ['label'], () => i18n.t(`closures:section.when.${value}`)),
);

const isWhen = (value: string): value is ClosureWhen => (WHENS as readonly string[]).includes(value);

const idOf = (closure: Closure) => closure.id;

function ClosureRow({
  closure,
  today,
  busy,
  onDelete,
}: {
  closure: Closure;
  today: string;
  busy: boolean;
  onDelete: () => void;
}) {
  const { t } = useTranslation('closures');
  const kind = CLOSURE_KIND_DISPLAY[closure.kind];
  const ongoing = closure.startsOn <= today && closure.endsOn >= today;
  const ended = closure.endsOn < today;
  return (
    <SettingRow
      className={actionRow}
      leading={
        <span aria-hidden className={cx(tile, softTones[ended ? 'neutral' : kind.tone])}>
          <kind.icon />
        </span>
      }
      title={closure.reason}
      titleClassName="break-words"
      meta={t('section.meta', {
        kind: kind.label,
        units: closure.unit?.name ?? t('allUnits'),
        period: closurePeriod(closure.startsOn, closure.endsOn),
      })}
      metaClassName="tabular-nums"
      trailing={
        (ongoing || closure.deletable) && (
          <span className={rowActions}>
            {ongoing && <StatusChip tone="warning">{t('section.ongoing')}</StatusChip>}
            {closure.deletable && (
              <Button
                variant="danger-outline"
                size="sm"
                icon={<LuTrash2 />}
                aria-label={t('section.deleteRowLabel', { reason: closure.reason })}
                loading={busy}
                onClick={onDelete}
              >
                {t('section.deleteRow')}
              </Button>
            )}
          </span>
        )
      }
    />
  );
}

export function ClosuresSection() {
  const { t } = useTranslation('closures');
  const today = useToday();
  const cardRef = useRef<HTMLElement>(null);
  const editor = useCatalogEditor<Closure>(cardRef);
  const [importing, setImporting] = useState(false);
  const [whenParam, setWhenParam] = useSearchParam(WHEN_PARAM);
  const when = isWhen(whenParam) ? whenParam : 'upcoming';
  const remove = useConfirmedAction<Closure>({
    keyOf: idOf,
    run: (closure) => closuresApi.remove(closure.id),
    invalidate: [queryKeys.catalog.closures],
    success: () => t('section.deleted'),
    confirm: (closure) => ({
      title: closure
        ? t('section.confirm.title', { reason: closure.reason })
        : t('section.confirm.titleFallback'),
      description: t('section.confirm.description'),
      confirmLabel: t('section.confirm.confirm'),
    }),
    messages: closureMessages,
  });

  return (
    <SettingsCard
      id="fechamentos"
      ref={cardRef}
      title={t('section.title')}
      description={t('section.description')}
      stackActions
      action={
        <>
          <Dropdown
            compact
            label={t('section.whenLabel')}
            labelHidden
            placeholder={t('section.when.upcoming')}
            options={WHEN_OPTIONS}
            value={when}
            onChange={(value) =>
              setWhenParam(value === 'upcoming' ? '' : value, { replace: true, reset: [PAGE_PARAM] })
            }
          />
          <CardAddButton
            label={t('section.import')}
            icon={<LuCalendarPlus />}
            compact
            onClick={() => setImporting(true)}
          />
          <CardAddButton label={t('section.add')} compact onClick={editor.create} />
        </>
      }
    >
      <PagedList
        param={PAGE_PARAM}
        label={t('section.pages')}
        queryKey={[...queryKeys.catalog.closures, when]}
        load={(page, signal) => closuresApi.list(page, when, signal)}
        messages={closureMessages}
      >
        {(items) => (
          <ItemList
            items={items}
            keyOf={idOf}
            empty={t(`section.empty.${when}`)}
            renderItem={(closure) => (
              <ClosureRow
                closure={closure}
                today={today}
                busy={remove.isBusy(closure)}
                onDelete={() => remove.ask(closure)}
              />
            )}
          />
        )}
      </PagedList>
      {editor.panel(
        () => t('section.add'),
        (_item, close) => (
          <ClosureForm onDone={close} />
        ),
      )}
      <HolidaysImport open={importing} onClose={() => setImporting(false)} fallbackFocus={cardRef} />
      {remove.confirmation}
    </SettingsCard>
  );
}
