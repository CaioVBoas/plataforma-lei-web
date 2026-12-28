import { useMutation } from '@tanstack/react-query';
import * as projectsApi from '../api/projectsApi';
import { useInvalidateProjectLifecycle } from './useInvalidateProjectLifecycle';

/** Levar uma demanda livre para a disciplina. Quem chama é a janela do cardápio, em demands. */
export const useAdoptDemand = () => {
  const invalidateLifecycle = useInvalidateProjectLifecycle();
  // A recusa costuma ser porque a demanda já virou projeto: reler mostra a demanda e os projetos como estão agora.
  return useMutation({ mutationFn: projectsApi.adoptDemand, onSuccess: invalidateLifecycle, onError: invalidateLifecycle });
};
