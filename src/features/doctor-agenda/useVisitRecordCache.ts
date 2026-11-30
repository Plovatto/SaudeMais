import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@lib/api/api-error';
import { queryKeys } from '@lib/query-keys';
import type { VisitRecord } from './doctor-api';

export function useVisitRecordCache(appointmentId: string) {
  const queryClient = useQueryClient();
  return {
    saved: (record: VisitRecord) => {
      queryClient.setQueryData(queryKeys.doctor.visitRecord(appointmentId), record);
      void queryClient.invalidateQueries({ queryKey: queryKeys.doctor.noteHistory(appointmentId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.doctor.patientEncounterLists });
      void queryClient.invalidateQueries({ queryKey: queryKeys.doctor.clinicalSummaries });
    },
    failed: (error: unknown) => {
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.doctor.visitRecord(appointmentId) });
      }
      return false;
    },
  };
}
