import { DELETED_FOCAL_NAME, DELETED_PROFESSOR_NAME } from '@/domain/deletedAccount';
import { canWithdraw, demandStatus } from '@/domain/projectLifecycle';
import { db, findOrThrow } from '../db';
import { projectsOfDemand } from './demandView';

/**
 * A demanda sai do cardápio ou volta a ele conforme os projetos dela. A de quem
 * excluiu a conta não volta, nem por desistência nem por encerramento.
 */
export const syncDemandStatus = (demandId: string) => {
  const demand = db.demands.find((candidate) => candidate.id === demandId);
  if (!demand) return;
  const status = demandStatus(projectsOfDemand(demandId));
  if (status === 'open' && db.departedOrganizations.includes(demand.organization.id)) db.demands = db.demands.filter((candidate) => candidate !== demand);
  else demand.status = status;
};

/**
 * Saem os dados do representante, a logo e a capa. As demandas sem projeto saem
 * do cardápio (na API voltam a rascunho, que sem conta ninguém vê).
 */
export const eraseOrganization = () => {
  const id = db.orgAccount.organizationId;
  const organization = findOrThrow(db.organizations, id, 'Organização não encontrada.');
  const contact = { focalName: DELETED_FOCAL_NAME, focalRole: '', email: '', channel: '' };

  db.departedOrganizations.push(id);
  organization.contact = contact;
  delete organization.logo;
  delete organization.cover;

  db.demands = db.demands.filter((demand) => demand.organization.id !== id || demand.status === 'in-project');
  for (const demand of db.demands.filter((candidate) => candidate.organization.id === id)) {
    delete demand.organization.logo;
    for (const reply of demand.questions.flatMap((question) => question.replies)) {
      if (reply.by !== organization.name) reply.by = `${DELETED_FOCAL_NAME}, ${organization.name}`;
    }
  }
  for (const project of db.projects.filter((candidate) => candidate.organization.id === id)) {
    delete project.organization.logo;
    project.contact = { ...contact };
  }
};

/**
 * Sai o que é só do docente. Projeto registrado no SIGAA, disciplina com
 * co-docente e pergunta respondida também são de outra pessoa e ficam sem o nome.
 */
export const eraseTeacher = () => {
  const { name, email } = db.account;
  const shared = new Set(db.disciplines.filter((discipline) => discipline.coTeachers.length > 0).map((discipline) => discipline.id));
  const dropped = db.projects.filter((project) => !shared.has(project.disciplineId) && canWithdraw(project));

  db.projects = db.projects.filter((project) => !dropped.includes(project));
  dropped.forEach((project) => syncDemandStatus(project.demandId));
  db.disciplines = db.disciplines.filter((discipline) => shared.has(discipline.id) || db.projects.some((project) => project.disciplineId === discipline.id));

  for (const demand of db.demands) {
    demand.watching = false;
    if (demand.invitation?.to.toLowerCase() === email.toLowerCase()) delete demand.invitation;
    demand.questions = demand.questions.filter((question) => !question.mine || question.replies.length > 0);
    for (const question of demand.questions.filter((candidate) => candidate.mine)) {
      question.mine = false;
      question.teacherName = DELETED_PROFESSOR_NAME;
    }
  }
  for (const entry of db.organizations.flatMap((organization) => organization.history)) {
    if (entry.teacherName === name) entry.teacherName = DELETED_PROFESSOR_NAME;
  }
};
