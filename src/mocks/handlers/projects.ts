import { daysBetween, isLinkWindowOpen } from '@/domain/calendar';
import { maxTeams } from '@/domain/disciplineRules';
import { isAboveLevel } from '@/domain/matching';
import { buildMilestones, canWithdraw, demandStatus, emptyPlanSections, isPlanLocked, nextMilestone } from '@/domain/projectLifecycle';
import type { Project } from '@/domain/types';
import type { AdoptDemandInput, CompleteMilestoneInput, UpdatePlanSectionInput } from '@/features/projects/shared/types';
import { db, findOrThrow, RuleError } from '../db';
import { generatePlan, generateWorkload } from '../seed/plans';
import { projectsOfDemand } from './demandView';
import { withUsage } from './disciplines';

const NOT_FOUND = 'Projeto não encontrado.';

export const listProjects = (): Project[] => db.projects;

export const getProject = (id: string) => findOrThrow(db.projects, id, NOT_FOUND);

/** A demanda sai do cardápio ou volta a ele conforme os projetos dela. */
const syncDemandStatus = (demandId: string) => {
  const demand = db.demands.find((candidate) => candidate.id === demandId);
  if (demand) demand.status = demandStatus(projectsOfDemand(demandId));
};

/** Levar uma demanda livre para a disciplina: as regras 1, 3, 4 e 5 do docs/fluxos.md são checadas aqui. */
export const adoptDemand = ({ demandId, disciplineId, teams }: AdoptDemandInput): Project => {
  const demand = findOrThrow(db.demands, demandId, 'Demanda não encontrada.');
  const discipline = withUsage(findOrThrow(db.disciplines, disciplineId, 'Disciplina não encontrada.'));

  if (demand.status !== 'open') throw new RuleError('Outro docente já levou esta demanda para uma disciplina.');
  if (!discipline.isCurrent) throw new RuleError(`Só disciplinas de ${db.calendar.id} recebem demandas.`);
  // Cobertura abaixo da metade não bloqueia (regra 9): a tela avisa e o docente confirma. Só a altura do curso impede.
  if (isAboveLevel(demand, discipline)) {
    throw new RuleError(`Esta demanda pede mais do que a altura do curso de ${discipline.name}. Se a turma dá conta, ajuste a disciplina.`);
  }
  if (!isLinkWindowOpen(db.calendar)) throw new RuleError('O prazo para levar demandas para disciplinas deste semestre terminou.');
  if (teams < 1 || teams > maxTeams(discipline)) {
    throw new RuleError('O número de equipes precisa caber na turma.');
  }

  const { contact } = findOrThrow(db.organizations, demand.organization.id, 'Organização não encontrada.');
  const plan = generatePlan(demand.id);
  // A demanda pode voltar a virar projeto no mesmo semestre: o segundo ganha um número no fim.
  const baseId = `${demand.id}-${db.calendar.id.replace('.', '-')}`;
  const id = db.projects.some((project) => project.id === baseId) ? `${baseId}-${projectsOfDemand(demand.id).length + 1}` : baseId;
  const project: Project = {
    id,
    demandId: demand.id,
    title: plan[0]?.text || demand.title,
    organization: demand.organization,
    contact: { ...contact },
    disciplineId: discipline.id,
    disciplineName: discipline.name,
    semester: discipline.semester,
    teams,
    createdAt: db.calendar.today,
    milestones: buildMilestones(db.calendar),
    plan,
    workload: generateWorkload(demand.id),
  };

  db.projects.unshift(project);
  syncDemandStatus(demand.id);
  demand.watching = false;
  return project;
};

/** Regra 7: desistir só antes do registro no SIGAA. Sem outro projeto em aberto, a demanda volta ao cardápio. */
export const withdrawProject = (id: string) => {
  const project = getProject(id);
  if (!canWithdraw(project)) throw new RuleError('Depois do registro no SIGAA não é possível desistir pela plataforma.');
  db.projects = db.projects.filter((candidate) => candidate.id !== id);
  syncDemandStatus(project.demandId);
};

export const updatePlanSection = ({ projectId, sectionIndex, text }: UpdatePlanSectionInput): Project => {
  const project = getProject(projectId);
  if (isPlanLocked(project)) throw new RuleError('O plano já foi registrado no SIGAA e não muda mais por aqui.');
  const section = project.plan[sectionIndex];
  if (!section) throw new RuleError('Seção do plano não encontrada.');
  if (text.length > section.limit) throw new RuleError(`${section.title} passa do limite de ${section.limit} caracteres do SIGAA.`);
  section.text = text;
  if (sectionIndex === 0 && text.trim()) project.title = text.trim();
  return project;
};

export const updateTeams = (projectId: string, teams: number): Project => {
  const project = getProject(projectId);
  const discipline = findOrThrow(db.disciplines, project.disciplineId, 'Disciplina não encontrada.');
  if (teams < 1 || teams > maxTeams(discipline)) throw new RuleError('O número de equipes precisa caber na turma.');
  project.teams = teams;
  return project;
};

/** As etapas seguem a ordem fixa; cada uma tem a sua exigência antes de ser marcada. */
export const completeMilestone = ({ projectId, milestoneId, doneAt = db.calendar.today, note, sigaaCode, outcome }: CompleteMilestoneInput): Project => {
  const project = getProject(projectId);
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

  if (milestoneId === 'sigaa' && sigaaCode?.trim()) project.sigaaCode = sigaaCode.trim();

  next.doneAt = doneAt;
  if (note?.trim()) next.note = note.trim();
  if (milestoneId === 'closing') syncDemandStatus(project.demandId);
  return project;
};
