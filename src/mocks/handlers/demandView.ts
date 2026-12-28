import type { Demand } from '@/domain/types';
import { db } from '../db';

/** Os projetos de uma demanda, o mais recente primeiro. */
export const projectsOfDemand = (demandId: string) =>
  db.projects.filter((project) => project.demandId === demandId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/**
 * A demanda como o docente que está na sessão a vê: com a logo atual da
 * organização e a indicação do L.E.I. só se ela foi para ele e ele ainda não
 * teve projeto com a demanda.
 */
export const forTeacher = ({ invitation, ...demand }: Demand): Demand => {
  const logo = db.organizations.find((organization) => organization.id === demand.organization.id)?.logo;
  const mine = invitation && invitation.to.toLowerCase() === db.account.email.toLowerCase() && projectsOfDemand(demand.id).length === 0;
  return {
    ...demand,
    organization: logo ? { ...demand.organization, logo } : demand.organization,
    ...(mine ? { invitation } : {}),
  };
};
