import { DELETED_FOCAL_NAME, DELETED_PROFESSOR_NAME } from '@/domain/deletedAccount';
import { isOngoing, projectStage } from '@/domain/projectLifecycle';
import { db, findOrThrow } from '../db';
import { projectsOfDemand } from './demandView';

/**
 * A demanda de quem excluiu a conta só continua enquanto uma turma está com ela.
 * Depois disso volta a rascunho na API, que sem conta ninguém vê, e some daqui.
 */
export const dropAbandonedDemand = (demandId: string) => {
  const demand = db.demands.find((candidate) => candidate.id === demandId);
  if (!demand || !db.departedOrganizations.includes(demand.organization.id)) return;
  if (!projectsOfDemand(demandId).some(isOngoing)) db.demands = db.demands.filter((candidate) => candidate !== demand);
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

  // Na API o que está em análise volta a rascunho: a análise simulada só publica o que ainda está em análise.
  for (const submission of db.submissions.filter((candidate) => candidate.organization.id === id)) {
    submission.stage = 'draft';
    delete submission.review;
  }
  db.demands.filter((demand) => demand.organization.id === id).forEach((demand) => dropAbandonedDemand(demand.id));
  for (const demand of db.demands.filter((candidate) => candidate.organization.id === id)) {
    delete demand.organization.logo;
    for (const reply of demand.questions.flatMap((question) => question.replies)) {
      if (reply.by !== organization.name) reply.by = `${DELETED_FOCAL_NAME}, ${organization.name}`;
    }
  }
  for (const project of db.projects.filter((candidate) => candidate.organization.id === id)) {
    delete project.organization.logo;
    project.contact = { ...contact };
    project.organizationDeparted = true;
    // Ninguém mais responde: a proposta enviada se encerra junto com a conta.
    if (project.stage === 'sent') Object.assign(project, { stage: 'withdrawn', endedBy: 'organization' });
  }
};

/**
 * Sai o que é só do docente. Projeto registrado no SIGAA, disciplina com
 * co-docente e pergunta respondida também são de outra pessoa e ficam sem o nome.
 */
export const eraseTeacher = () => {
  const { name, email } = db.account;
  const shared = new Set(db.disciplines.filter((discipline) => discipline.coTeachers.length > 0).map((discipline) => discipline.id));
  const dropped = db.projects.filter((project) => !shared.has(project.disciplineId) && project.stage !== 'registered');

  db.projects = db.projects.filter((project) => !dropped.includes(project));
  // O combinado vai junto: um projeto novo com o mesmo id não pode herdar o histórico.
  dropped.forEach((project) => delete db.panels[project.id]);
  // Registrado e sem outro docente na turma: pausa, e a demanda volta ao cardápio. Encerrado não muda.
  const paused = db.projects.filter((project) => !shared.has(project.disciplineId) && projectStage(project) === 'running');
  paused.forEach((project) => Object.assign(project, { pausedAt: db.calendar.today }));
  dropped.forEach((project) => dropAbandonedDemand(project.demandId));
  paused.forEach((project) => dropAbandonedDemand(project.demandId));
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
