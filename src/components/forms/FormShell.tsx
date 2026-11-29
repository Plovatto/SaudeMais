import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, DrawerBody, DrawerFooter, FormAlert, useDialogTitleId } from '@components/ui';

export interface FormShellProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  alert: string | null;
  submitting: boolean;
  onCancel: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
  children: ReactNode;
}

export function FormShell({
  onSubmit,
  alert,
  submitting,
  onCancel,
  submitLabel,
  submitDisabled = false,
  children,
}: FormShellProps) {
  const { t } = useTranslation();
  const titleId = useDialogTitleId();
  return (
    <form
      aria-labelledby={titleId}
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-1 flex-col"
    >
      <DrawerBody>
        {children}
        {alert && <FormAlert>{alert}</FormAlert>}
      </DrawerBody>
      <DrawerFooter>
        <Button variant="secondary" disabled={submitting} onClick={onCancel}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={submitting} disabled={submitDisabled}>
          {submitLabel ?? t('actions.save')}
        </Button>
      </DrawerFooter>
    </form>
  );
}
