import { CLASS_LABELS } from '@/content/glossary';
import { daysBetween, isLinkWindowOpen } from '@/domain/calendar';
import { effectiveDates } from '@/domain/classDates';
import { hasSlot } from '@/domain/classLimit';
import { maxTeams } from '@/domain/disciplineRules';
import { isAboveLevel } from '@/domain/matching';
import {
  buildMilestones,
  emptyPlanSections,
  isAccepted,
  isPlanLocked,
  nextMilestone,
  PROPOSAL_LIMITS,
  proposalBlock,
  transition,
} from '@/domain/projectLifecycle';
import type { Party, Project } from '@/domain/types';
import type { CompleteMilestoneInput, ProposalInput, UpdatePlanSectionInput } from '@/features/projects/shared/types';
import { db, findOrThrow, RuleError } from '../db';
import { generatePlan, generateWorkload } from '../seed/plans';
import { dropAbandonedDemand } from './departure';
import { classLimitOf, isOnMenu, projectsOfOrganization } from './demandView';
import { withUsage } from './disciplines';

const NOT_FOUND = 'Projeto não encontrado.';

export const listProjects = (): Project[] => db.projects;

export const getProject = (id: string) => findOrThrow(db.projects, id, NOT_FOUND);

const NO_CONTACT = { focalName: '', focalRole: '', email: '', channel: '' };

/** A organização só entrega o contato depois de aceitar. */
export const getContact = (organizationId: string) => findOrThrow(db.organizations, organizationId, 'Organização não encontrada.').contact;

/** O motivo é opcional dos dois lados; vazio não é guardado. */
export const cleanReason = (reason?: string) => {
  const text = reason?.trim();
  if (text && text.length > PROPOSAL_LIMITS.reason) throw new RuleError(`O motivo passa de ${PROPOSAL_LIMITS.reason} caracteres.`);
  return text || undefined;
};

/** Recusa ou desistência: o registro fica, com quem encerrou e o motivo. */
export const endProposal = (project: Project, action: 'refuse' | 'withdraw', by: Party, reason?: string) => {
  const stage = transition(project.stage, action, by);
  if (!stage) {
    throw new RuleError(
      project.stage === 'registered' ? 'Depois do registro no SIGAA não é possível desistir pela plataforma.' : 'Esta proposta já mudou. Atualize a página.',
    );
  }
  Object.assign(project, { stage, endedBy: by, endReason: cleanReason(reason) });
  dropAbandonedDemand(project.demandId);
};

/** Propor uma demanda para a turma: as regras 1, 3, 4 e 5 do docs/fluxos.md são checadas aqui. */
export const proposeDemand = ({ demandId, disciplineId, teams, message }: ProposalInput): Project => {
  const demand = findOrThrow(db.demands, demandId, 'Demanda não encontrada.');
  const discipline = withUsage(findOrThrow(db.disciplines, disciplineId, CLASS_LABELS.classNotFound));
  const note = message?.trim();

  if (!isOnMenu(demand)) throw new RuleError('Esta demanda não está recebendo propostas agora.');
  if (!discipline.isCurrent) throw new RuleError(`Só turmas de ${db.calendar.id} recebem demandas.`);
  // Cobertura abaixo da metade não bloqueia (regra 9): a tela avisa e o docente confirma. Só a altura do curso impede.
  if (isAboveLevel(demand, discipline)) {
    throw new RuleError(`Esta demanda pede mais do que a altura do curso de ${discipline.name}. Se a turma dá conta, ajuste o cadastro dela.`);
  }
  if (!discipline.dates) throw new RuleError('As datas desta turma ainda não foram preenchidas. Quem leciona precisa informá-las na turma.');
  if (!isLinkWindowOpen(discipline, db.calendar.today)) throw new RuleError('O prazo semestral para vincular projetos já encerrou.');
  if (teams < 1 || teams > maxTeams(discipline)) throw new RuleError('O número de equipes precisa caber na turma.');
  if (note && note.length > PROPOSAL_LIMITS.message) throw new RuleError(`A mensagem passa de ${PROPOSAL_LIMITS.message} caracteres.`);
  const block = proposalBlock(db.projects, demandId, disciplineId);
  if (block === 'open') throw new RuleError('Esta turma já tem uma proposta em aberto para esta demanda.');
  if (block === 'refused') throw new RuleError('A organização já recusou esta turma nesta demanda. Outra turma pode propor.');

  // A mesma demanda pode ser proposta mais de uma vez no semestre: as seguintes ganham um número no fim.
  const baseId = `${demand.id}-${db.calendar.id.replace('.', '-')}`;
  let id = baseId;
  for (let next = 2; db.projects.some((project) => project.id === id); next++) id = `${baseId}-${next}`;
  const project: Project = {
    id,
    demandId: demand.id,
    title: demand.title,
    organization: demand.organization,
    contact: NO_CONTACT,
    disciplineId: discipline.id,
    disciplineName: discipline.name,
    semester: discipline.semester,
    teams,
    createdAt: db.calendar.today,
    stage: 'sent',
    ...(note && { message: note }),
    milestones: [],
    plan: [],
    workload: [],
  };

  db.projects.unshift(project);
  demand.watching = false;
  return project;
};

/** O aceite cria as etapas, o plano e a carga horária, e libera o contato. */
export const startProject = (project: Project) => {
  const stage = transition(project.stage, 'accept', 'organization');
  if (!stage) throw new RuleError('Esta proposta já mudou. Atualize a página.');
  if (!hasSlot(classLimitOf(project.organization.id), projectsOfOrganization(project.organization.id), project.demandId)) {
    throw new RuleError('O limite de turmas de vocês já foi atingido. Um lugar volta quando um projeto termina ou uma turma desiste.');
  }
  const record = db.disciplines.find((candidate) => candidate.id === project.disciplineId);
  const dates = record ? withUsage(record).dates : effectiveDates(undefined, db.calendar);
  if (!dates) throw new RuleError('As datas desta turma ainda não foram preenchidas. Quem leciona precisa informá-las na turma.');
  const plan = generatePlan(project.demandId);
  Object.assign(project, {
    stage,
    title: plan[0]?.text || project.title,
    contact: { ...getContact(project.organization.id) },
    milestones: buildMilestones(dates, db.calendar),
    plan,
    workload: generateWorkload(project.demandId),
  });
};

export const withdrawProject = (id: string, reason?: string) => endProposal(getProject(id), 'withdraw', 'teacher', reason);

/** Plano, equipes e etapas só existem em proposta aceita. */
const getAccepted = (id: string) => {
  const project = getProject(id);
  if (!isAccepted(project)) throw new RuleError('A organização ainda não aceitou esta proposta, ou ela foi encerrada.');
  return project;
};

export const updatePlanSection = ({ projectId, sectionIndex, text }: UpdatePlanSectionInput): Project => {
  const project = getAccepted(projectId);
  if (isPlanLocked(project)) throw new RuleError('O plano já foi registrado no SIGAA e não muda mais por aqui.');
  const section = project.plan[sectionIndex];
  if (!section) throw new RuleError('Seção do plano não encontrada.');
  if (text.length > section.limit) throw new RuleError(`${section.title} passa do limite de ${section.limit} caracteres do SIGAA.`);
  section.text = text;
  if (sectionIndex === 0 && text.trim()) project.title = text.trim();
  return project;
};

export const updateTeams = (projectId: string, teams: number): Project => {
  const project = getAccepted(projectId);
  const discipline = findOrThrow(db.disciplines, project.disciplineId, CLASS_LABELS.classNotFound);
  if (teams < 1 || teams > maxTeams(discipline)) throw new RuleError('O número de equipes precisa caber na turma.');
  project.teams = teams;
  return project;
};

/** As etapas seguem a ordem fixa; cada uma tem a sua exigência antes de ser marcada. */
export const completeMilestone = ({ projectId, milestoneId, doneAt = db.calendar.today, note, sigaaCode, outcome }: CompleteMilestoneInput): Project => {
  const project = getAccepted(projectId);
  const next = nextMilestone(project.milestones);

  if (!next || next.id !== milestoneId) throw new RuleError('Conclua as etapas na ordem.');
  if (daysBetween(db.calendar.today, doneAt) > 0) throw new RuleError('A data não pode estar no futuro.');

  if (milestoneId === 'plan') {
    const empty = emptyPlanSections(project);
    if (empty.length > 0) throw new RuleError(`Preencha ${empty.map((section) => section.title).join(', ')} antes de confirmar o plano.`);
  }

  if (milestoneId === 'closing') {
    if (!outcome?.summary.trim()) throw new RuleError('Conte em poucas linhas o que ficou com a organização.');
    project.outcome = { summary: outcome.summary.trim(), adoption: outcome.adoption };
    // Regra 10: o resultado vai para o histórico da organização.
    const organization = db.organizations.find((candidate) => candidate.id === project.organization.id);
    organization?.history.unshift({
      title: project.title,
      semester: project.semester,
      disciplineName: project.disciplineName,
      teacherName: db.account.name,
      result: project.outcome.summary,
    });
  }

  if (milestoneId === 'sigaa') {
    // O registro transforma a proposta em projeto: o plano trava e ninguém mais desiste.
    const stage = transition(project.stage, 'register', 'teacher');
    if (!stage) throw new RuleError('Este projeto já está registrado no SIGAA.');
    project.stage = stage;
    if (sigaaCode?.trim()) project.sigaaCode = sigaaCode.trim();
  }

  next.doneAt = doneAt;
  if (note?.trim()) next.note = note.trim();
  if (milestoneId === 'closing') dropAbandonedDemand(project.demandId);
  return project;
};
