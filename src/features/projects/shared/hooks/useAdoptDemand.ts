import { useMutation } from '@tanstack/react-query';
import { useInvalidateQueries } from '@/hooks/useInvalidateQueries';
import { queryKeys } from '@/lib/queryKeys';
import * as projectsApi from '../api/projectsApi';
import { useInvalidateProjectLifecycle } from './useInvalidateProjectLifecycle';

/** Levar uma demanda livre para a disciplina. Quem chama é a janela do cardápio, em demands. */
export const useAdoptDemand = () => {
  const invalidateLifecycle = useInvalidateProjectLifecycle();
  const invalidate = useInvalidateQueries();
  // A recusa costuma ser porque outro docente levou antes: reler mostra a demanda como está agora.
  return useMutation({ mutationFn: projectsApi.adoptDemand, onSuccess: invalidateLifecycle, onError: () => invalidate([queryKeys.demands]) });
};
