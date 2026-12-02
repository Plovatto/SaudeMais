import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuFileText } from 'react-icons/lu';
import { Button, Chevron, CountBadge, Drawer } from '@components/ui';
import { DocumentList, type DocumentListProps } from './DocumentList';

export function IssuedDocuments(props: DocumentListProps) {
  const { t } = useTranslation('documents');
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const total = props.query.data?.total;

  return (
    <>
      <Button
        ref={trigger}
        variant="secondary"
        aria-haspopup="dialog"
        className="w-full justify-between"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-2">
          <LuFileText aria-hidden className="size-4" />
          {t('section.listLabel')}
        </span>
        <span className="flex items-center gap-2">
          {total !== undefined && (
            <CountBadge inline className="bg-role-soft text-role-text">
              {total}
            </CountBadge>
          )}
          <Chevron />
        </span>
      </Button>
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
