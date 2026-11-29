import { useMutation } from '@tanstack/react-query';
import { useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { isStale, staleMessages } from '@components/bookings/stale-appointment';
import { ConfirmDialog, useToast } from '@components/ui';
import type { DoctorAppointment } from '@lib/api/models';
import { formatDateTime } from '@lib/date';
import { canTakeFocus } from '@lib/focus';
import { errorMessage } from '@lib/messages/errors';
import { CompleteDialog } from './CompleteDialog';
import type { Decision } from './decisions';
import type { CompletionInput } from './doctor-api';

export const nextTask = () => new Promise((resolve) => setTimeout(resolve));

interface Request {
  decision: Decision;
  appointment: DoctorAppointment;
  completion?: CompletionInput;
}

export function useDecisions(refresh: () => Promise<unknown>, fallbackFocus: RefObject<HTMLElement | null>) {
  const { t } = useTranslation('doctorAgenda');
  const { show } = useToast();
  const [asking, setAsking] = useState<Request | null>(null);
  const close = () => setAsking(null);
  const settle = async (trigger: Element | null | undefined) => {
    await refresh();
    await nextTask();
    if (trigger && !canTakeFocus(trigger)) fallbackFocus.current?.focus();
  };
  const mutation = useMutation({
    mutationFn: ({ decision, appointment, completion = {} }: Request) =>
      decision.send(appointment, completion),
    onMutate: () => document.activeElement,
    onSuccess: async (_data, { decision }, trigger) => {
      show({ message: t(`decisions.${decision.key}.success`), tone: 'success' });
      await settle(trigger);
    },
    onError: async (error, { decision }, trigger) => {
      const stale = isStale(error);
      if (decision.recordsMetrics && !stale) return;
      show({ message: errorMessage(error, staleMessages), tone: 'danger' });
      if (stale) await settle(trigger);
    },
  });
  const run = (request: Request) => mutation.mutate(request, { onSettled: close });
  const complete = async (completion: CompletionInput) => {
    if (!asking) return;
    await mutation.mutateAsync({ ...asking, completion });
    close();
  };
  const confirmation = asking?.decision.confirmation;
  return {
    busy: mutation.isPending,
    pendingFor: (id: string) =>
      mutation.isPending && mutation.variables.appointment.id === id ? mutation.variables.decision : null,
    request: (decision: Decision, appointment: DoctorAppointment) =>
      decision.confirmation || decision.recordsMetrics
        ? setAsking({ decision, appointment })
        : run({ decision, appointment }),
    dialog: (
      <>
        <ConfirmDialog
          open={confirmation !== undefined}
          title={confirmation ? t(`decisions.${confirmation}.title`) : ''}
          description={
            asking &&
            confirmation &&
            t(`decisions.${confirmation}.description`, {
              patient: asking.appointment.patient.fullName,
              date: formatDateTime(asking.appointment.startsAt),
            })
          }
          confirmLabel={confirmation ? t(`decisions.${confirmation}.confirm`) : ''}
          loading={mutation.isPending}
          onConfirm={() => asking && run(asking)}
          onClose={close}
          fallbackFocus={fallbackFocus}
        />
        <CompleteDialog
          appointment={asking?.decision.recordsMetrics ? asking.appointment : null}
          loading={mutation.isPending}
          onSubmit={complete}
          onClose={close}
          fallbackFocus={fallbackFocus}
        />
      </>
    ),
  };
}
