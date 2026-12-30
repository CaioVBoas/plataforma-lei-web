import { useMutation, useQuery } from '@tanstack/react-query';
import { useInvalidateQueries } from '@/hooks/useInvalidateQueries';
import { queryKeys } from '@/lib/queryKeys';
import * as demandsApi from './demandsApi';

/** O cardápio: as demandas de organizações que ainda têm lugar para mais uma turma. */
export const useMenu = () => useQuery({ queryKey: queryKeys.demands, queryFn: demandsApi.getMenu });

export const useDemand = (id: string) => useQuery({ queryKey: queryKeys.demand(id), queryFn: () => demandsApi.getDemand(id) });

export const useToggleWatch = () => {
  const invalidate = useInvalidateQueries();
  return useMutation({ mutationFn: demandsApi.toggleWatch, onSettled: () => invalidate([queryKeys.demands]) });
};

/** A pergunta aparece na demanda na hora; cardápio e notificações também atualizam. */
export const useAskQuestion = () => {
  const invalidate = useInvalidateQueries();
  return useMutation({ mutationFn: demandsApi.askQuestion, onSuccess: (demand) => invalidate([queryKeys.demand(demand.id), queryKeys.demands]) });
};
