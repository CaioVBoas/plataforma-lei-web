import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useInvalidateQueries } from '@/hooks/useInvalidateQueries';
import { queryKeys } from '@/lib/queryKeys';
import * as orgPortalApi from './orgPortalApi';

export const useOrgAccount = () => useQuery({ queryKey: queryKeys.orgAccount, queryFn: orgPortalApi.getOrgAccount });

// No backend, nome e cargo da conta são os do ponto focal: salvar um recarrega o outro.
export const useUpdateOrgAccount = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateQueries();
  return useMutation({
    mutationFn: orgPortalApi.updateOrgAccount,
    onSuccess: (account) => {
      queryClient.setQueryData(queryKeys.orgAccount, account);
      invalidate([queryKeys.orgProfile]);
    },
  });
};

export const useMarkOrgTutorialSeen = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orgPortalApi.markOrgTutorialSeen,
    // Some na hora: quem abriu o Como funciona e volta ao Início não vê o convite de novo enquanto salva.
    onMutate: () => {
      queryClient.setQueryData<Awaited<ReturnType<typeof orgPortalApi.getOrgAccount>>>(queryKeys.orgAccount, (account) => account && { ...account, tutorialSeen: true });
    },
    onSuccess: (account) => queryClient.setQueryData(queryKeys.orgAccount, account),
  });
};

/**
 * Se a gravação falhar, a conta é lida de novo antes de mostrar o erro: quando
 * o limite já existia (422), a pergunta some sozinha.
 */
export const useDefineClassLimit = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateQueries();
  return useMutation({
    mutationFn: orgPortalApi.defineClassLimit,
    onSuccess: () => {
      queryClient.setQueryData<Awaited<ReturnType<typeof orgPortalApi.getOrgAccount>>>(queryKeys.orgAccount, (account) => account && { ...account, classLimitDefined: true });
    },
    onError: () => invalidate([queryKeys.orgAccount]),
  });
};

export const useOrgProfile = () => useQuery({ queryKey: queryKeys.orgProfile, queryFn: orgPortalApi.getOrgProfile });

export const useUpdateOrgProfile = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateQueries();
  return useMutation({
    mutationFn: orgPortalApi.updateOrgProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.orgProfile, profile);
      invalidate([queryKeys.orgAccount]);
    },
  });
};

/** A logo e a capa aparecem também para os docentes: a lista e a página das organizações recarregam. */
export const useUpdateOrgImages = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateQueries();
  return useMutation({
    mutationFn: orgPortalApi.updateOrgImages,
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.orgProfile, profile);
      invalidate([queryKeys.organizations]);
    },
  });
};

/** A análise roda sozinha no servidor: enquanto há demanda nela, a tela pergunta de novo. */
const TRIAGE_POLL_MS = 5000;

export const useOrgDemands = () =>
  useQuery({
    queryKey: queryKeys.orgDemands,
    queryFn: orgPortalApi.getOrgDemands,
    refetchInterval: (query) => (query.state.data?.some((demand) => demand.stage === 'in-review') ? TRIAGE_POLL_MS : false),
  });

export const useOrgDemand = (id: string) =>
  useQuery({
    queryKey: queryKeys.orgDemand(id),
    queryFn: () => orgPortalApi.getOrgDemand(id),
    refetchInterval: (query) => (query.state.data?.stage === 'in-review' ? TRIAGE_POLL_MS : false),
  });

/** Salvar, enviar, excluir e responder mexem na lista e no detalhe: tudo que é da organização é recarregado. */
const useOrgMutation = <Payload, Result>(mutationFn: (payload: Payload) => Promise<Result>) => {
  const invalidate = useInvalidateQueries();
  return useMutation({ mutationFn, onSuccess: () => invalidate([queryKeys.org]) });
};

export const useSaveDraft = () => useOrgMutation(orgPortalApi.saveDraft);

export const useSubmitForReview = () => useOrgMutation(orgPortalApi.submitForReview);

export const useAnswerTriage = () => useOrgMutation(orgPortalApi.answerTriage);

export const useDeleteDraft = () => useOrgMutation(orgPortalApi.deleteDraft);

export const useAnswerQuestion = () => useOrgMutation(orgPortalApi.answerQuestion);

export const useOrgQuestions = () => useQuery({ queryKey: queryKeys.orgQuestions, queryFn: orgPortalApi.getOrgQuestions });

export const useOrgProjects = () => useQuery({ queryKey: queryKeys.orgProjects, queryFn: orgPortalApi.getOrgProjects });

export const useOrgProject = (id: string) => useQuery({ queryKey: queryKeys.orgProject(id), queryFn: () => orgPortalApi.getOrgProject(id) });
