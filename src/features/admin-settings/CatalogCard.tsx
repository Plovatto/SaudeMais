import { CardAddButton, ItemList } from '@components/ui';
import type { QueryKey } from '@tanstack/react-query';
import { useRef, type ReactNode } from 'react';
import type { Page } from '@lib/api/page';
import { CatalogRow } from './CatalogRow';
import { catalogMessages } from './catalog-messages';
import { PagedList } from './PagedList';
import { SettingsCard } from './SettingsCard';
import { useCatalogEditor } from '@hooks/useCatalogEditor';

interface CatalogItem {
  id: string;
  isActive: boolean;
}

export interface CatalogCardProps<T extends CatalogItem> {
  id: string;
  title: string;
  icon: ReactNode;
  addLabel: string;
  createLabel: string;
  pagesLabel: string;
  editLabel: string;
  empty: string;
  statusLabels: readonly [active: string, inactive: string];
  queryKey: QueryKey;
  load: (page: number, signal: AbortSignal) => Promise<Page<T>>;
  describe: (item: T) => { name: string; details: string };
  renderForm: (item: T | null, close: () => void) => ReactNode;
}

const idOf = (item: CatalogItem) => item.id;

export function CatalogCard<T extends CatalogItem>({
  id,
  title,
  icon,
  addLabel,
  createLabel,
  pagesLabel,
  editLabel,
  empty,
  statusLabels,
  queryKey,
  load,
  describe,
  renderForm,
}: CatalogCardProps<T>) {
  const cardRef = useRef<HTMLElement>(null);
  const editor = useCatalogEditor<T>(cardRef);

  return (
    <SettingsCard
      id={id}
      ref={cardRef}
      title={title}
      action={<CardAddButton label={addLabel} onClick={editor.create} />}
    >
      <PagedList
        param={`pagina-${id}`}
        label={pagesLabel}
        queryKey={queryKey}
        load={load}
        messages={catalogMessages}
      >
        {(items) => (
          <ItemList
            items={items}
            keyOf={idOf}
            empty={empty}
            renderItem={(item) => (
              <CatalogRow
                {...describe(item)}
                icon={icon}
                isActive={item.isActive}
                status={statusLabels[item.isActive ? 0 : 1]}
                onEdit={() => editor.edit(item)}
              />
            )}
          />
        )}
      </PagedList>
      {editor.panel((item) => (item ? editLabel : createLabel), renderForm)}
    </SettingsCard>
  );
}
