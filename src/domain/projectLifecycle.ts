import { addDays, daysBetween, earliest } from './calendar';
import type { ClassDates, IsoDate, Milestone, MilestoneId, Party, Project, ProposalStage, SemesterCalendar } from './types';

/** As seis etapas, sempre nesta ordem (seção 3 do docs/fluxos.md). */
export const MILESTONE_ORDER: MilestoneId[] = ['plan', 'kickoff', 'sigaa', 'midterm', 'final', 'closing'];

/** O estado que aparece na tela: o da proposta, mais o encerramento e a pausa, que saem das etapas. */
export type ProjectStage = 'sent' | 'planning' | 'running' | 'paused' | 'done' | 'refused' | 'withdrawn';

export const PROPOSAL_LIMITS = { message: 600, reason: 500 } as const;

export type ProposalAction = 'accept' | 'refuse' | 'withdraw' | 'register';

/** Quem pode fazer cada coisa, e a partir de onde. O que não está aqui não acontece. */
const TRANSITIONS: Record<ProposalAction, { to: ProposalStage; from: Partial<Record<Party, ProposalStage[]>> }> = {
  accept: { to: 'negotiating', from: { organization: ['sent'] } },
  refuse: { to: 'refused', from: { organization: ['sent'] } },
  withdraw: { to: 'withdrawn', from: { teacher: ['sent', 'negotiating'], organization: ['negotiating'] } },
  register: { to: 'registered', from: { teacher: ['negotiating'] } },
};

/** O estado depois da ação, ou nada quando ela não cabe. */
export const transition = (stage: ProposalStage, action: ProposalAction, by: Party) =>
  TRANSITIONS[action].from[by]?.includes(stage) ? TRANSITIONS[action].to : undefined;

const PLAN_REVIEW_DAYS = 7;
const KICKOFF_DAYS = 14;

/** Prazos de um projeto que acabou de nascer, derivados das datas da turma. Aceite antes das aulas conta do início do semestre. */
export const buildMilestones = (dates: ClassDates, { startsAt, today }: Pick<SemesterCalendar, 'startsAt' | 'today'>): Milestone[] => {
  const start = today < startsAt ? startsAt : today;
  const dueDates: Record<MilestoneId, IsoDate> = {
    plan: earliest(addDays(start, PLAN_REVIEW_DAYS), dates.linkDeadline),
    kickoff: earliest(addDays(start, KICKOFF_DAYS), dates.linkDeadline),
    sigaa: dates.linkDeadline,
    midterm: dates.midtermAt,
    final: dates.finalAt,
    closing: dates.endsAt,
  };
  return MILESTONE_ORDER.map((id) => ({ id, dueAt: dueDates[id] }));
};

const isDone = (milestones: Milestone[], id: MilestoneId) => Boolean(milestones.find((milestone) => milestone.id === id)?.doneAt);

type Lifecycle = Pick<Project, 'stage' | 'milestones' | 'pausedAt'>;

export const projectStage = ({ stage, milestones, pausedAt }: Lifecycle): ProjectStage => {
  if (stage === 'sent' || stage === 'refused' || stage === 'withdrawn') return stage;
  if (isDone(milestones, 'closing')) return 'done';
  if (pausedAt) return 'paused';
  return stage === 'registered' ? 'running' : 'planning';
};

/** A organização aceitou: há etapas, plano e contato dos dois lados. */
export const isAccepted = ({ stage }: Pick<Project, 'stage'>) => stage === 'negotiating' || stage === 'registered';

/** A turma está com a organização agora: aceita e ainda não encerrada. */
export const isOngoing = (project: Lifecycle) => ['planning', 'running'].includes(projectStage(project));

/** Proposta ou projeto em aberto: a mesma turma não propõe a mesma demanda de novo. */
export const isOpenProposal = (project: Lifecycle) => project.stage === 'sent' || isOngoing(project);

/** Por que a turma não pode propor esta demanda, se não puder. Recusada não volta; outra turma pode. */
export const proposalBlock = (
  projects: (Lifecycle & Pick<Project, 'demandId' | 'disciplineId'>)[],
  demandId: string,
  disciplineId: string,
): 'refused' | 'open' | undefined => {
  const same = projects.filter((project) => project.demandId === demandId && project.disciplineId === disciplineId);
  if (same.some(isOpenProposal)) return 'open';
  return same.some((project) => project.stage === 'refused') ? 'refused' : undefined;
};

export const nextMilestone = (milestones: Milestone[]) => milestones.find((milestone) => !milestone.doneAt);

/** Só turma aceita e em andamento tem etapa a cumprir: quem desistiu ou pausou guarda as etapas, mas não deve prazo. */
export const nextStep = (project: Lifecycle) => (isOngoing(project) ? nextMilestone(project.milestones) : undefined);

export const completedCount = (milestones: Milestone[]) => milestones.filter((milestone) => milestone.doneAt).length;

export const isOverdue = (milestone: Milestone, today: IsoDate) => !milestone.doneAt && daysBetween(today, milestone.dueAt) < 0;

/** Regra 7: depois do registro no SIGAA, o compromisso é institucional. */
export const canWithdraw = ({ stage }: Pick<Project, 'stage'>, by: Party) => Boolean(transition(stage, 'withdraw', by));

export const DELIVERY_COMMENT_LIMIT = 1000;

/** A organização confirma uma vez só, e só o que já encerrou. */
export const canConfirmDelivery = (project: Lifecycle & Pick<Project, 'deliveryConfirmedAt'>) =>
  project.stage === 'registered' && projectStage(project) === 'done' && !project.deliveryConfirmedAt;

/** "2026.1" vem antes de "2026.2"; o anterior a "2026.1" é "2025.2". */
const previousSemester = (semester: string) => {
  const [year, term] = semester.split('.').map(Number);
  return term === 1 ? `${year - 1}.2` : `${year}.1`;
};

/** O lembrete no Início vale para o semestre atual e o anterior. Os mais antigos continuam confirmáveis na página do projeto. */
export const shouldRemindDelivery = (project: Parameters<typeof canConfirmDelivery>[0] & Pick<Project, 'semester'>, currentSemester: string) =>
  canConfirmDelivery(project) && [currentSemester, previousSemester(currentSemester)].includes(project.semester);

/** Regra 8: o plano registrado é o texto oficial. */
export const isPlanLocked = ({ stage }: Pick<Project, 'stage'>) => stage === 'registered';

export const emptyPlanSections = (project: Pick<Project, 'plan'>) => project.plan.filter((section) => !section.text.trim());
