import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuFolderOpen } from 'react-icons/lu';
import { Chevron, Drawer } from '@components/ui';
import { pressableTile, tileLarge } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { DocumentList, type DocumentListProps } from './DocumentList';

export function IssuedDocuments(props: DocumentListProps) {
  const { t } = useTranslation('documents');
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const total = props.query.data?.total;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-label={t('section.listLabel')}
        onClick={() => setOpen(true)}
        className={cx(pressableTile, 'group flex w-full items-center gap-3 p-4 text-start')}
      >
        <span aria-hidden className={tileLarge}>
          <LuFolderOpen />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-text text-sm font-semibold">{t('section.title')}</span>
          <span className="text-text-secondary text-[0.8125rem] tabular-nums">
            {total === undefined ? t('section.listLabel') : t('section.count', { count: total })}
          </span>
        </span>
        <Chevron />
      </button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={t('section.listLabel')}
        fallbackFocus={trigger}
      >
        <div className="px-5 pb-5">
          <DocumentList {...props} />
        </div>
      </Drawer>
    </>
  );
}
