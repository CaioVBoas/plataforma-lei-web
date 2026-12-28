import { demandStatus, isOpenProposal } from '@/domain/projectLifecycle';
import type { Demand } from '@/domain/types';
import { db } from '../db';

/** Os projetos de uma demanda, o mais recente primeiro. */
export const projectsOfDemand = (demandId: string) =>
  db.projects.filter((project) => project.demandId === demandId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** A demanda sai do cardápio ou volta a ele conforme os projetos dela. */
export const syncDemandStatus = (demandId: string) => {
  const demand = db.demands.find((candidate) => candidate.id === demandId);
  if (demand) demand.status = demandStatus(projectsOfDemand(demandId));
};

/**
 * A demanda como o docente que está na sessão a vê: com a logo atual da
 * organização, a indicação do L.E.I. só se ela foi para ele e ele ainda não
 * propôs a demanda, e a proposta dele que está em aberto.
 */
export const forTeacher = ({ invitation, ...demand }: Demand): Demand => {
  const logo = db.organizations.find((organization) => organization.id === demand.organization.id)?.logo;
  const projects = projectsOfDemand(demand.id);
  const mine = invitation && invitation.to.toLowerCase() === db.account.email.toLowerCase() && projects.length === 0;
  const open = projects.find(isOpenProposal);
  return {
    ...demand,
    organization: logo ? { ...demand.organization, logo } : demand.organization,
    ...(mine ? { invitation } : {}),
    ...(open ? { myProposal: { id: open.id, stage: open.stage } } : {}),
  };
};
