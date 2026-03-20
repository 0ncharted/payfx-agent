import { useQueryClient } from "@tanstack/react-query";
import {
  useAddWorker as useGeneratedAddWorker,
  useUpdateWorker as useGeneratedUpdateWorker,
  useDeleteWorker as useGeneratedDeleteWorker,
  useRunPayroll as useGeneratedRunPayroll,
  useLogPayroll as useGeneratedLogPayroll,
  useDeleteTransaction as useGeneratedDeleteTransaction,
  getGetWorkersQueryKey,
  getGetTransactionsQueryKey,
  getGetTreasuryQueryKey,
} from "@workspace/api-client-react";

export function useAddWorker() {
  const queryClient = useQueryClient();
  return useGeneratedAddWorker({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWorkersQueryKey() });
      },
    },
  });
}

export function useUpdateWorker() {
  const queryClient = useQueryClient();
  return useGeneratedUpdateWorker({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWorkersQueryKey() });
      },
    },
  });
}

export function useDeleteWorker() {
  const queryClient = useQueryClient();
  return useGeneratedDeleteWorker({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWorkersQueryKey() });
      },
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useGeneratedDeleteTransaction({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
      },
    },
  });
}

export function useRunPayroll() {
  const queryClient = useQueryClient();
  return useGeneratedRunPayroll({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWorkersQueryKey() });
      },
    },
  });
}

export function useLogPayroll() {
  const queryClient = useQueryClient();
  return useGeneratedLogPayroll({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTreasuryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWorkersQueryKey() });
      },
    },
  });
}
