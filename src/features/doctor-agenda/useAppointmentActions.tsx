import { useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { CancelBookingDialog } from '@components/bookings/CancelBookingDialog';
import { Drawer, DrawerBody } from '@components/ui';
import { visitTypeLabels } from '@constants/visit-types';
import { cancelAppointment } from '@lib/api/cancel-api';
import type { DoctorAppointment } from '@lib/api/models';
import { formatDateTime } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { AppointmentActions, AppointmentHeading, AppointmentInfo } from './AppointmentCard';
import { nextTask, useDecisions } from './useDecisions';
import { VisitRecordPanel } from './VisitRecordPanel';

const cancelCopy = (t: TFunction<'doctorAgenda'>, appointment: DoctorAppointment | null) =>
  appointment?.status === 'pending'
    ? {
        title: t('cancel.declineTitle'),
        confirmLabel: t('cancel.declineConfirm'),
        success: t('cancel.declined'),
      }
    : { title: t('cancel.title') };

export function useAppointmentActions(fallbackFocus: RefObject<HTMLElement | null>) {
  const { t } = useTranslation('doctorAgenda');
  const queryClient = useQueryClient();
  const [cancelling, setCancelling] = useState<DoctorAppointment | null>(null);
  const [viewing, setViewing] = useState<DoctorAppointment | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.doctor.all });
  const decisions = useDecisions(refresh, fallbackFocus);
  const closeView = () => setViewing(null);

  return {
    busy: decisions.busy,
    pendingFor: decisions.pendingFor,
    decide: decisions.request,
    cancel: setCancelling,
    view: setViewing,
    dialogs: (
      <>
        <Drawer
          open={viewing !== null}
          onClose={closeView}
          title={t('detail.title')}
          fallbackFocus={fallbackFocus}
        >
          {viewing && (
            <DrawerBody>
              <AppointmentHeading appointment={viewing} morphFrom="drawer" />
              <AppointmentInfo appointment={viewing} />
              {viewing.status === 'completed' && <VisitRecordPanel appointment={viewing} />}
              <AppointmentActions
                appointment={viewing}
                morphFrom="drawer"
                pending={null}
                busy={decisions.busy}
                onDecide={(decision, appointment) => {
                  closeView();
                  void nextTask().then(() => decisions.request(decision, appointment));
                }}
                onCancel={(appointment) => {
                  closeView();
                  setCancelling(appointment);
                }}
              />
            </DrawerBody>
          )}
        </Drawer>
        <CancelBookingDialog
          target={cancelling}
          {...cancelCopy(t, cancelling)}
          summary={
            cancelling
              ? t('cancel.summary', {
                  visitType: visitTypeLabels[cancelling.visitType],
                  patient: cancelling.patient.fullName,
                  date: formatDateTime(cancelling.startsAt),
                })
              : undefined
          }
          reason="required"
          cancel={cancelAppointment}
          refresh={refresh}
          onClose={() => setCancelling(null)}
          fallbackFocus={fallbackFocus}
        />
        {decisions.dialog}
      </>
    ),
  };
}
