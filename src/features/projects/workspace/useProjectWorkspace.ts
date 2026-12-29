import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useToast } from '@/components/feedback/toastContext';
import { panelAccess } from '@/domain/projectPanel';
import type { Project } from '@/domain/types';
import { useInvalidateQueries } from '@/hooks/useInvalidateQueries';
import { queryKeys } from '@/lib/queryKeys';
import * as projectsApi from '../shared/api/projectsApi';
import { useProjectPanel } from '../shared/hooks/useProjectPanel';
import { useInvalidateProjectLifecycle } from '../shared/hooks/useInvalidateProjectLifecycle';

/* Consulta e ações da tela de um projeto: só o workspace usa. */

export const useProject = (id: string) => useQuery({ queryKey: queryKeys.project(id), queryFn: () => projectsApi.getProject(id) });

/**
 * A recusa do servidor costuma dizer que o outro lado agiu antes: tudo é relido
 * e o motivo vai num aviso, porque a tela pode mudar e levar a janela junto.
 */
const useRereadOnError = () => {
  const invalidateLifecycle = useInvalidateProjectLifecycle();
  const toast = useToast();
  return (error: Error) => {
    toast.show(error.message);
    void invalidateLifecycle();
  };
};

/** Pedidos de ajuste que o docente ainda não marcou como resolvidos. Depois do registro, não há o que cobrar. */
export const useOpenRequests = ({ id, stage, organizationDeparted }: Pick<Project, 'id' | 'stage' | 'organizationDeparted'>) => {
  // De quem saiu da plataforma não se cobra resposta.
  const editable = panelAccess({ stage }) === 'edit' && !organizationDeparted;
  const { data } = useProjectPanel('teacher', id, editable);
  return editable ? (data?.requests.filter((request) => !request.resolvedAt).length ?? 0) : 0;
};

export const useWithdrawProject = () => {
  const invalidateLifecycle = useInvalidateProjectLifecycle();
  const onError = useRereadOnError();
  // Sem esperar a releitura: a tela muda com ela, e levaria junto o aviso de que deu certo.
  return useMutation({
    mutationFn: projectsApi.withdrawProject,
    onSuccess: () => {
      void invalidateLifecycle();
    },
    onError,
  });
};

/** Mutations que só mudam o próprio projeto atualizam o cache dele sem ida ao servidor. */
const useProjectMutation = <Input,>(mutationFn: (input: Input) => Promise<Project>, alsoInvalidate: QueryKey[] = [], onError?: (error: Error) => void) => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateQueries();
  return useMutation({
    mutationFn,
    onError,
    onSuccess: (project) => {
      queryClient.setQueryData(queryKeys.project(project.id), project);
      return Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.projects, exact: true }), invalidate(alsoInvalidate)]);
    },
  });
};

export const useUpdatePlanSection = () => useProjectMutation(projectsApi.updatePlanSection);

export const useUpdateTeams = () => useProjectMutation(projectsApi.updateTeams);

/** Concluir o projeto muda a contagem da disciplina, pode devolver a demanda ao cardápio e escreve no histórico da organização. */
export const useCompleteMilestone = () => {
  const onError = useRereadOnError();
  return useProjectMutation(projectsApi.completeMilestone, [queryKeys.demands, queryKeys.disciplines, queryKeys.organizations], onError);
};
