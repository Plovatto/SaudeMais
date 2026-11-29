import { Fragment, useCallback, useState, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Drawer } from '@components/ui';

type Editing<T> = { item: T | null } | null;

export function useCatalogEditor<T>(fallbackFocus: RefObject<HTMLElement | null>) {
  const { i18n } = useTranslation();
  const [editing, setEditing] = useState<Editing<T>>(null);
  const close = useCallback(() => setEditing(null), []);
  const panel = (
    titleOf: (item: T | null) => string,
    formOf: (item: T | null, close: () => void) => ReactNode,
    dismissible = true,
  ) => (
    <Drawer
      open={editing !== null}
      onClose={close}
      dismissible={dismissible}
      title={editing ? titleOf(editing.item) : ''}
      fallbackFocus={fallbackFocus}
    >
      {editing && <Fragment key={i18n.resolvedLanguage}>{formOf(editing.item, close)}</Fragment>}
    </Drawer>
  );
  return { create: () => setEditing({ item: null }), edit: (item: T) => setEditing({ item }), panel };
}
