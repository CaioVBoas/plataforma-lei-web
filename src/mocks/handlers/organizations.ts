import type { OrganizationDetail, OrganizationSummary } from '@/features/organizations/types';
import type { OrganizationHistoryEntry } from '@/domain/types';
import { db, findOrThrow } from '../db';
import { isOnMenu } from './demandView';
import { isAccepted } from '@/domain/projectLifecycle';

/** Demandas no cardápio. */
const openDemandsOf = (organizationId: string) =>
  db.demands.filter((demand) => demand.organization.id === organizationId && isOnMenu(demand));

export const listOrganizations = (): OrganizationSummary[] =>
  db.organizations.map(({ contact: _contact, ...organization }) => ({ ...organization, openDemands: openDemandsOf(organization.id).length }));

/**
 * O histórico guarda o texto do encerramento; se foi adotado e confirmado vem
 * do projeto, quando a demonstração o traz. O recado da organização não sai.
 */
const withDelivery = (organizationId: string, history: OrganizationHistoryEntry[]) =>
  history.map((entry) => {
    const project = db.projects.find(
      (candidate) => candidate.organization.id === organizationId && candidate.semester === entry.semester && candidate.outcome?.summary === entry.result,
    );
    if (!project?.outcome) return entry;
    return { ...entry, adoption: project.outcome.adoption, deliveryConfirmed: Boolean(project.deliveryConfirmedAt) };
  });

/** Demandas e projetos saem enxutos, na mesma forma que a API devolve. */
export const getOrganization = (id: string): OrganizationDetail => {
  const { contact, ...organization } = findOrThrow(db.organizations, id, 'Organização não encontrada.');
  const myProjects = db.projects.filter((project) => project.organization.id === id && isAccepted(project));
  return {
    organization: { ...organization, history: withDelivery(id, organization.history) },
    // Regra 6: o contato só aparece para quem já tem projeto com a organização.
    contact: myProjects.length > 0 ? contact : undefined,
    openDemands: openDemandsOf(id).map(({ id: demandId, title }) => ({ id: demandId, title })),
    myProjects: myProjects.map(({ id: projectId, title, semester, disciplineName }) => ({ id: projectId, title, semester, disciplineName })),
  };
};
