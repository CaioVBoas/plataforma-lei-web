import { hasSlot } from '@/domain/classLimit';
import { activeInvitation } from '@/domain/matching';
import { isOngoing } from '@/domain/projectLifecycle';
import type { Demand } from '@/domain/types';
import { db, type DemandRecord } from '../db';

/** Os projetos de uma demanda, o mais recente primeiro. */
export const projectsOfDemand = (demandId: string) =>
  db.projects.filter((project) => project.demandId === demandId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Só a organização que entra no portal tem limite na demonstração. */
export const classLimitOf = (organizationId: string) =>
  [db.orgAccount, db.spareOrgAccount].find((account) => account.organizationId === organizationId)?.classLimit ?? null;

export const projectsOfOrganization = (organizationId: string) => db.projects.filter((project) => project.organization.id === organizationId);

/** No cardápio enquanto a organização está na plataforma e tem lugar para mais uma turma nesta demanda. */
export const isOnMenu = ({ id, organization, takenByColleague }: DemandRecord) => {
  if (db.departedOrganizations.includes(organization.id)) return false;
  const colleague = takenByColleague ? [{ demandId: id, stage: 'registered' as const, milestones: [] }] : [];
  return hasSlot(classLimitOf(organization.id), [...projectsOfOrganization(organization.id), ...colleague], id);
};

/**
 * A demanda como o docente que está na sessão a vê: com a logo atual da
 * organização, a indicação do L.E.I. só se ela foi para ele e ele ainda não
 * propôs a demanda, e a proposta dele. Com mais de uma turma, vale a aceita,
 * depois a enviada, depois as encerradas; em empate, a mais recente.
 */
export const forTeacher = ({ invitation, takenByColleague, ...demand }: DemandRecord): Demand => {
  const logo = db.organizations.find((organization) => organization.id === demand.organization.id)?.logo;
  const projects = projectsOfDemand(demand.id);
  const mine = invitation && invitation.to.toLowerCase() === db.account.email.toLowerCase() && projects.length === 0;
  const recent = [...projects].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const match = db.matches[demand.id];
  // Turma removida ou de semestre passado não é mais sugerida.
  const current = match && db.disciplines.some((discipline) => discipline.id === match.disciplineId && discipline.semester === db.calendar.id);
  const proposal = recent.find(isOngoing) ?? recent.find((project) => project.stage === 'sent') ?? recent[0];
  const shown =
    mine &&
    activeInvitation(
      { invitation, match: current ? match : undefined, level: demand.level },
      db.disciplines.filter((discipline) => discipline.semester === db.calendar.id),
    );
  return {
    ...demand,
    status: isOnMenu({ ...demand, takenByColleague }) ? 'open' : 'full',
    organization: logo ? { ...demand.organization, logo } : demand.organization,
    ...(current ? { match } : {}),
    ...(shown ? { invitation: shown } : {}),
    ...(proposal ? { myProposal: { id: proposal.id, stage: proposal.stage } } : {}),
  };
};
