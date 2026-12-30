import { submissionTitle } from '@/domain/submission';
import type { Demand, DemandSubmission, OrgAccount } from '@/domain/types';
import { mapOrgTypeToTipoParceiro, mapTipoParceiroToOrgType, type TipoParceiro } from '@/features/auth/types';
import { api, apiClient, mocksEnabled } from '@/lib/apiClient';
import { orgProjectFromApi, type ApiOrgProject } from '@/features/projects/shared/api/projectsContract';
import * as server from '@/mocks/handlers/orgPortal';
import { mockRequest } from '@/mocks/mockRequest';
import type {
  OrgAccountInput,
  OrgDemandDetail,
  OrgDemandSummary,
  OrgImagesInput,
  OrgProfile,
  OrgProfileInput,
  SaveDraftPayload,
  SubmitDemandPayload,
} from './types';

/** O backend trafega o tipo como enum; a tela mostra o rótulo do seletor. */
type ApiOrgProfile = Omit<OrgProfile, 'organization'> & {
  organization: Omit<OrgProfile['organization'], 'type'> & { type: TipoParceiro };
};

const toOrgProfile = ({ organization, contact }: ApiOrgProfile): OrgProfile => ({
  organization: { ...organization, type: mapTipoParceiroToOrgType(organization.type) },
  contact,
});

export const getOrgAccount = () =>
  mocksEnabled
    ? mockRequest(() => server.getAccount())
    : api.get<OrgAccount>('/org-portal/account').then((response) => response.data);

/** Parcial: só o que mudou, para não sobrescrever o ponto focal salvo pelo perfil (no backend são as mesmas colunas). */
export const updateOrgAccount = (input: Partial<OrgAccountInput>) =>
  mocksEnabled
    ? mockRequest(() => server.updateAccount({ ...server.getAccount(), ...input }))
    : api.patch<OrgAccount>('/org-portal/account', input).then((response) => response.data);

export const markOrgTutorialSeen = () =>
  mocksEnabled
    ? mockRequest(() => server.markTutorialSeen())
    : api.patch<OrgAccount>('/org-portal/account', { tutorialSeen: true }).then((response) => response.data);

export const defineClassLimit = async (classLimit: number): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.defineClassLimit(classLimit));
  await apiClient.post('/org-portal/account/class-limit', { classLimit });
};

export const getOrgProfile = () =>
  mocksEnabled
    ? mockRequest(() => server.getProfile())
    : api.get<ApiOrgProfile>('/org-portal/profile').then((response) => toOrgProfile(response.data));

export const updateOrgProfile = (input: OrgProfileInput) =>
  mocksEnabled
    ? mockRequest(() => server.updateProfile(input))
    : api
        .patch<ApiOrgProfile>('/org-portal/profile', { ...input, type: mapOrgTypeToTipoParceiro(input.type) })
        .then((response) => toOrgProfile(response.data));

export const updateOrgImages = (input: OrgImagesInput) =>
  mocksEnabled
    ? mockRequest(() => server.updateImages(input))
    : api.patch<ApiOrgProfile>('/org-portal/profile/images', input).then((response) => toOrgProfile(response.data));

export const getOrgDemands = async (): Promise<OrgDemandSummary[]> => {
  const demands = mocksEnabled
    ? await mockRequest(() => server.listDemands())
    : (await apiClient.get<OrgDemandSummary[]>('/org-portal/demands')).data;
  return demands.map((demand) => ({ ...demand, title: submissionTitle(demand) }));
};

export const getOrgDemand = async (id: string): Promise<OrgDemandDetail> => {
  if (mocksEnabled) return mockRequest(() => server.getDemand(id));
  const response = await apiClient.get<OrgDemandDetail>(`/org-portal/demands/${id}`);
  return response.data;
};

export const saveDraft = async (payload: SaveDraftPayload): Promise<DemandSubmission> => {
  if (mocksEnabled) return mockRequest(() => server.saveDraft(payload));
  const response = await apiClient.post<DemandSubmission>('/org-portal/demands/draft', payload);
  return response.data;
};

export const submitForReview = async (payload: SubmitDemandPayload): Promise<DemandSubmission> => {
  if (mocksEnabled) return mockRequest(() => server.submitForReview(payload));
  const response = await apiClient.post<DemandSubmission>('/org-portal/demands/submit', payload);
  return response.data;
};

/** Responde a pergunta da análise. A demanda volta para a análise. */
export const answerTriage = async ({ demandId, answer, consent }: { demandId: string; answer: string; consent: boolean }): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.answerTriage(demandId, answer, consent));
  await apiClient.post(`/org-portal/demands/${demandId}/triage-answer`, { answer, consent });
};

export const deleteDraft = async (id: string): Promise<{ id: string }> => {
  if (mocksEnabled) return mockRequest(() => server.deleteDraft(id));
  const response = await apiClient.delete<{ id: string }>(`/org-portal/demands/draft/${id}`);
  return response.data;
};

export const answerQuestion = async (payload: {
  demandId: string;
  questionId: string;
  text: string;
}): Promise<Demand> => {
  if (mocksEnabled) return mockRequest(() => server.answerQuestion(payload));
  const response = await apiClient.post<Demand>(
    `/org-portal/demands/${payload.demandId}/questions/${payload.questionId}/answer`,
    { text: payload.text },
  );
  return response.data;
};

export const getOrgQuestions = async (): Promise<Demand[]> => {
  if (mocksEnabled) return mockRequest(() => server.listQuestionDemands());
  const response = await apiClient.get<Demand[]>('/org-portal/demands/questions');
  return response.data;
};

export const getOrgProjects = () =>
  mocksEnabled
    ? mockRequest(() => server.listProjects())
    : api.get<ApiOrgProject[]>('/org-portal/projects').then((response) => response.data.map(orgProjectFromApi));

export const getOrgProject = (id: string) =>
  mocksEnabled
    ? mockRequest(() => server.getProject(id))
    : api.get<ApiOrgProject>(`/org-portal/projects/${id}`).then((response) => orgProjectFromApi(response.data));

/** Aceitar, recusar e desistir da turma; o motivo é opcional. */
export const acceptProposal = async (id: string): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.acceptProposal(id));
  await apiClient.post(`/org-portal/proposals/${id}/accept`);
};

export const refuseProposal = async ({ id, reason }: { id: string; reason?: string }): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.refuseProposal(id, reason));
  await apiClient.post(`/org-portal/proposals/${id}/refuse`, { reason: reason?.trim() || undefined });
};

export const withdrawFromProject = async ({ id, reason }: { id: string; reason?: string }): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.withdrawFromProject(id, reason));
  await apiClient.post(`/org-portal/projects/${id}/withdraw`, { reason: reason?.trim() || undefined });
};

export const confirmDelivery = async ({ id, comment }: { id: string; comment?: string }): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.confirmDelivery(id, comment));
  await apiClient.post(`/org-portal/projects/${id}/confirm-delivery`, { comment: comment?.trim() || undefined });
};
