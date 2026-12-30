import { useQueryClient } from '@tanstack/react-query';
import { useInvalidateQueries } from '@/hooks/useInvalidateQueries';
import { queryKeys } from '@/lib/queryKeys';

/**
 * Propor e desistir mexem no cardápio, nos projetos das disciplinas
 * e no histórico das organizações, então tudo isso é recarregado.
 */
export const useInvalidateProjectLifecycle = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateQueries();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.projects }),
      invalidate([queryKeys.demands, queryKeys.disciplines, queryKeys.organizations, queryKeys.org]),
    ]);
};
