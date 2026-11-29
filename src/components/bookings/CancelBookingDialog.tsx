import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode, type RefObject } from 'react';
import { LuCircleX } from 'react-icons/lu';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Dialog, FormAlert, Textarea, useToast } from '@components/ui';
import { footerBar } from '@components/ui/styles';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { cx } from '@lib/cx';
import { FREE_TEXT_MAX, freeText } from '@lib/validation/text';
import { isStale, staleMessages } from './stale-appointment';

const schemas = {
  optional: z.object({ reason: freeText() }),
  required: z.object({ reason: freeText().min(1, 'Informe o motivo do cancelamento.') }),
};

type CancelValues = z.infer<typeof schemas.optional>;

interface CancelTarget {
  id: string;
  startsAt: string;
}

type ReasonMode = 'optional' | 'required' | 'none';

type Cancel = (id: string, startsAt: string, reason: string) => Promise<unknown>;

interface CancelFormProps {
  target: CancelTarget;
  reason: ReasonMode;
  cancel: Cancel;
  warning: ReactNode;
  confirmLabel: string;
  success: string;
  refresh: () => Promise<unknown>;
  onClose: () => void;
}

function CancelForm({
  target,
  reason: mode,
  cancel,
  warning,
  confirmLabel,
  success,
  refresh,
  onClose,
}: CancelFormProps) {
  const { show } = useToast();
  const [stale, setStale] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<CancelValues>({
    resolver: zodResolver(mode === 'required' ? schemas.required : schemas.optional),
    defaultValues: { reason: '' },
  });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    ['reason'],
    (error) => {
      if (isStale(error)) {
        setStale(true);
        void refresh();
      }
      return false;
    },
    staleMessages,
  );

  const onSubmit = handleSubmit(({ reason }) =>
    run(async () => {
      await cancel(target.id, target.startsAt, reason);
      show({ message: success, tone: 'success' });
      await refresh();
      onClose();
    }),
  );

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
      {warning}
      {mode !== 'none' && (
        <Textarea
          label={mode === 'required' ? 'Motivo' : 'Motivo (opcional)'}
          required={mode === 'required'}
          placeholder="Conte brevemente o motivo"
          maxLength={FREE_TEXT_MAX}
          disabled={stale}
          error={errors.reason?.message}
          {...register('reason')}
        />
      )}
      {alert && <FormAlert>{alert}</FormAlert>}
      <div
        className={cx(footerBar, '-mx-6 -mb-6 grid grid-cols-2 gap-2.5 px-6 py-3.5 sm:flex sm:justify-end')}
      >
        <Button variant="secondary" onClick={onClose} className={stale ? 'col-span-2' : undefined}>
          Voltar
        </Button>
        {!stale && (
          <Button type="submit" variant="danger" loading={isSubmitting}>
            {confirmLabel}
          </Button>
        )}
      </div>
    </form>
  );
}

interface CancelBookingDialogProps {
  target: CancelTarget | null;
  title: string;
  summary: string | undefined;
  details?: ReactNode;
  reason?: ReasonMode;
  cancel: Cancel;
  warning?: ReactNode;
  confirmLabel?: string;
  success?: string;
  refresh: () => Promise<unknown>;
  onClose: () => void;
  fallbackFocus: RefObject<HTMLElement | null>;
}

export function CancelBookingDialog({
  target,
  title,
  summary,
  details,
  reason = 'optional',
  cancel,
  warning,
  confirmLabel = 'Cancelar agendamento',
  success = 'Agendamento cancelado.',
  refresh,
  onClose,
  fallbackFocus,
}: CancelBookingDialogProps) {
  return (
    <Dialog
      open={target !== null}
      onClose={onClose}
      title={title}
      description={summary}
      icon={<LuCircleX />}
      tone="danger"
      fallbackFocus={fallbackFocus}
    >
      {target && details}
      {target && (
        <CancelForm
          key={target.id}
          target={target}
          reason={reason}
          cancel={cancel}
          warning={warning}
          confirmLabel={confirmLabel}
          success={success}
          refresh={refresh}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}
