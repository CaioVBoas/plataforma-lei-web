import { useMutation } from '@tanstack/react-query';
import * as projectsApi from '../api/projectsApi';
import { useInvalidateProjectLifecycle } from './useInvalidateProjectLifecycle';

/** Propor uma demanda para a turma. Quem chama é a janela do cardápio, em demands. */
export const useProposeDemand = () => {
  const invalidateLifecycle = useInvalidateProjectLifecycle();
  // A recusa costuma ser porque algo mudou: reler mostra a demanda e as propostas como estão agora.
  return useMutation({ mutationFn: projectsApi.proposeDemand, onSuccess: invalidateLifecycle, onError: invalidateLifecycle });
};
