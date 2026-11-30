import type { QueryKey } from '@tanstack/react-query';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBadgeCheck, LuPencil, LuTrash2 } from 'react-icons/lu';
import type { MenuItem } from '@components/ui';
import { useCatalogEditor } from '@hooks/useCatalogEditor';
import { useConfirmedAction } from '@hooks/useConfirmedAction';

export type EntryList = 'allergies' | 'medications' | 'problems';

interface Entry {
  id: string;
}

export interface EntryActionsOptions<T extends Entry> {
  list: EntryList;
  cardRef: RefObject<HTMLElement | null>;
  invalidate: readonly QueryKey[];
  nameOf: (entry: T) => string;
  canEdit: (entry: T) => boolean;
  remove: (id: string) => Promise<unknown>;
  confirm?: ((id: string) => Promise<unknown>) | undefined;
  needsConfirmation?: (entry: T) => boolean;
}

const idOf = (entry: Entry) => entry.id;

export function useEntryActions<T extends Entry>({
  list,
  cardRef,
  invalidate,
  nameOf,
  canEdit,
  remove,
  confirm,
  needsConfirmation = () => false,
}: EntryActionsOptions<T>) {
  const { t } = useTranslation('clinicalLists');
  const editor = useCatalogEditor<T>(cardRef);
  const removal = useConfirmedAction<T>({
    keyOf: idOf,
    run: (entry) => remove(entry.id),
    invalidate,
    success: () => t(`${list}.removed`),
    confirm: (entry) => ({
      title: t(`${list}.removeTitle`, { name: entry ? nameOf(entry) : '' }),
      description: t('removeDescription'),
      confirmLabel: t('actions.remove'),
    }),
    messages: {},
  });
  const confirmation = useConfirmedAction<T>({
    keyOf: idOf,
    run: (entry) => (confirm ? confirm(entry.id) : Promise.resolve()),
    invalidate,
    success: () => t(`${list}.confirmed`),
    messages: {},
  });
  const isBusy = (entry: T) => removal.isBusy(entry) || confirmation.isBusy(entry);

  const actionsOf = (entry: T, extra: readonly MenuItem[] = []): MenuItem[] => {
    const editable = canEdit(entry);
    const disabled = isBusy(entry);
    const items: MenuItem[] = [
      ...(confirm && needsConfirmation(entry)
        ? [{ label: t('actions.confirm'), icon: <LuBadgeCheck />, onSelect: () => confirmation.run(entry) }]
        : []),
      ...(editable
        ? [{ label: t('actions.edit'), icon: <LuPencil />, onSelect: () => editor.edit(entry) }]
        : []),
      ...extra,
      ...(editable
        ? [
            {
              label: t('actions.remove'),
              icon: <LuTrash2 />,
              tone: 'danger' as const,
              onSelect: () => removal.ask(entry),
            },
          ]
        : []),
    ];
    return items.map((item) => ({ ...item, disabled: disabled || item.disabled === true }));
  };

  return { editor, actionsOf, removal: removal.confirmation };
}
