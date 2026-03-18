import { useQueryClient } from "@tanstack/react-query";
import {
  useAddWorker as useGeneratedAddWorker,
  useRunPayroll as useGeneratedRunPayroll,
  getGetWorkersQueryKey,
  getGetTransactionsQueryKey,
  getGetTreasuryQueryKey,
} from "@workspace/api-client-react";

export function useAddWorker() {
  const queryClient = useQueryClient();
  
  return useGeneratedAddWorker({
    mutation: {
      onSuccess: () => {
        // Invalidate workers list when a new worker is added
        queryClient.invalidateQueries({ queryKey: getGetWorkersQueryKey() });
      },
    },
  });
}

export function useRunPayroll() {
  const queryClient = useQueryClient();
  
  return useGeneratedRunPayroll({
    mutation: {
      onSuccess: () => {
        // Payroll affects everything: balance, next pay dates, and transaction history
        queryClient.invalidateQueries({ queryKey: getGetTreasuryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWorkersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
      },
    },
  });
}
