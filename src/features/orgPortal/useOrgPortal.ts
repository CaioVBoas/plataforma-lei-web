import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/feedback/toastContext';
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

/**
 * A análise roda sozinha no servidor e leva de 10 a 30 segundos: a tela pergunta
 * de novo a cada 5 s nesse intervalo e, se demorar mais, cada vez mais espaçado.
 */
const FAST_POLLS = 6;
const TRIAGE_POLL_MS = [...Array<number>(FAST_POLLS).fill(5_000), 30_000, 60_000];
const pollsStartedAt = new WeakMap<object, number>();

const triageInterval = (query: { state: { dataUpdateCount: number } }, inReview: boolean) => {
  if (!inReview) {
    pollsStartedAt.delete(query);
    return false;
  }
  const start = pollsStartedAt.get(query) ?? query.state.dataUpdateCount;
  pollsStartedAt.set(query, start);
  return TRIAGE_POLL_MS[Math.min(query.state.dataUpdateCount - start, TRIAGE_POLL_MS.length - 1)];
};

export const useOrgDemands = () =>
  useQuery({
    queryKey: queryKeys.orgDemands,
    queryFn: orgPortalApi.getOrgDemands,
    refetchInterval: (query) => triageInterval(query, Boolean(query.state.data?.some((demand) => demand.stage === 'in-review'))),
  });

export const useOrgDemand = (id: string) =>
  useQuery({
    queryKey: queryKeys.orgDemand(id),
    queryFn: () => orgPortalApi.getOrgDemand(id),
    refetchInterval: (query) => triageInterval(query, query.state.data?.stage === 'in-review'),
  });

/** Salvar, enviar, excluir e responder mexem na lista e no detalhe: tudo que é da organização é recarregado. */
/** `onDone` roda mesmo que a tela que pediu já tenha saído, o que o retorno do `mutate` não faz. */
const useOrgMutation = <Payload, Result>(mutationFn: (payload: Payload) => Promise<Result>, onDone?: (result: Result) => void) => {
  const invalidate = useInvalidateQueries();
  return useMutation({
    mutationFn,
    onSuccess: async (result) => {
      await invalidate([queryKeys.org]);
      onDone?.(result);
    },
  });
};

type Saved = Awaited<ReturnType<typeof orgPortalApi.saveDraft>>;

export const useSaveDraft = (onDone: (saved: Saved) => void) => useOrgMutation(orgPortalApi.saveDraft, onDone);

export const useSubmitForReview = (onDone: (sent: Saved) => void) => useOrgMutation(orgPortalApi.submitForReview, onDone);

export const useAnswerTriage = (onDone: () => void) => useOrgMutation(orgPortalApi.answerTriage, onDone);

export const useDeleteDraft = () => useOrgMutation(orgPortalApi.deleteDraft);

export const useAnswerQuestion = () => useOrgMutation(orgPortalApi.answerQuestion);

export const useOrgQuestions = () => useQuery({ queryKey: queryKeys.orgQuestions, queryFn: orgPortalApi.getOrgQuestions });

export const useOrgProjects = () => useQuery({ queryKey: queryKeys.orgProjects, queryFn: orgPortalApi.getOrgProjects });

export const useOrgProject = (id: string) => useQuery({ queryKey: queryKeys.orgProject(id), queryFn: () => orgPortalApi.getOrgProject(id) });

/**
 * Responder uma proposta, desistir e confirmar a entrega mudam o portal inteiro
 * e o que o docente vê. A lista é relida também na recusa do servidor: o
 * projeto pode já ter mudado.
 */
const useProjectAnswer = <Payload,>(mutationFn: (payload: Payload) => Promise<void>) => {
  const invalidate = useInvalidateQueries();
  const toast = useToast();
  return useMutation({
    mutationFn,
    // Aqui, e não no cartão: se o projeto mudou do outro lado, ele some na releitura e levaria o erro.
    onError: (error) => toast.show(error.message),
    // Sem esperar a releitura: o cartão sai da tela com ela, e levaria junto o aviso e a navegação.
    onSettled: () => {
      void invalidate([queryKeys.org, queryKeys.projects, queryKeys.demands, queryKeys.disciplines, queryKeys.organizations]);
    },
  });
};

export const useAcceptProposal = () => useProjectAnswer(orgPortalApi.acceptProposal);

export const useRefuseProposal = () => useProjectAnswer(orgPortalApi.refuseProposal);

export const useWithdrawFromProject = () => useProjectAnswer(orgPortalApi.withdrawFromProject);

export const useConfirmDelivery = () => useProjectAnswer(orgPortalApi.confirmDelivery);
