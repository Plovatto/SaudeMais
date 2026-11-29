import { useId, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuClock, LuGlobe, LuShapes, LuUserRound } from 'react-icons/lu';
import { Drawer, DrawerBody, InfoList, staggerChildren, type InfoItem } from '@components/ui';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import { i18n } from '@lib/i18n';
import type { AuditLog } from './audit-api';
import { actionLabel, actorName, areaOf, ENTITY_LABELS, metadataRows } from './audit-catalog';
import { AuditAreaIcon } from './AuditAreaIcon';

export interface AuditEntryDrawerProps {
  entry: AuditLog | undefined;
  onClose: () => void;
  fallbackFocus: RefObject<HTMLElement | null>;
}

function summaryOf(entry: AuditLog): InfoItem[] {
  const entity = entry.entityType
    ? (ENTITY_LABELS[entry.entityType] ?? entry.entityType)
    : i18n.t('audit:entry.noItem');
  return [
    {
      key: 'when',
      icon: <LuClock />,
      label: i18n.t('audit:entry.when'),
      value: formatDateTime(entry.createdAt),
    },
    {
      key: 'who',
      icon: <LuUserRound />,
      label: i18n.t('audit:entry.who'),
      value: actorName(entry),
      hint: entry.actor?.email,
    },
    {
      key: 'what',
      icon: <LuShapes />,
      label: i18n.t('audit:entry.item'),
      value: entity,
      hint: entry.entityId ?? undefined,
    },
    {
      key: 'ip',
      icon: <LuGlobe />,
      label: i18n.t('audit:entry.ip'),
      value: entry.ip ?? i18n.t('audit:entry.noIp'),
    },
  ];
}

export function AuditEntryDrawer({ entry, onClose, fallbackFocus }: AuditEntryDrawerProps) {
  const { t } = useTranslation('audit');
  const detailsId = useId();
  const area = entry && areaOf(entry.action);
  const rows = entry ? metadataRows(entry.metadata) : [];
  return (
    <Drawer
      side
      open={entry !== undefined}
      onClose={onClose}
      title={entry ? actionLabel(entry.action) : t('entry.fallbackTitle')}
      fallbackFocus={fallbackFocus}
    >
      {entry && area && (
        <DrawerBody>
          <div className={cx('flex flex-col gap-4', staggerChildren('rise', 1))}>
            <div className="flex items-center gap-3">
              <AuditAreaIcon action={entry.action} />
              <p className="text-text-secondary text-[0.8125rem]">{area.label}</p>
            </div>
            <InfoList items={summaryOf(entry)} />
            <section aria-labelledby={detailsId} className="border-border flex flex-col gap-2 border-t pt-4">
              <h2 id={detailsId} className="text-text text-sm font-semibold">
                {t('entry.details')}
              </h2>
              {rows.length === 0 ? (
                <p className="text-text-muted text-[0.8125rem]">{t('entry.noDetails')}</p>
              ) : (
                <dl className="divide-border flex flex-col divide-y">
                  {rows.map((row) => (
                    <div key={row.key} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
                      <dt className="text-text-muted text-xs">{row.label}</dt>
                      <dd className="text-text text-sm break-words">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          </div>
        </DrawerBody>
      )}
    </Drawer>
  );
}
