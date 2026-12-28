import { projectStage } from './projectLifecycle';
import type { Demand, DemandDraft, DemandSubmission, Milestone, SubmissionReview, SubmissionStage } from './types';

/**
 * Regras da demanda do lado da organização: o que é preciso para enviar à
 * análise, quando ainda dá para editar e como cada pedido aparece para ela.
 */

export const SUBMISSION_LIMITS = {
  title: 80,
  problem: 220,
  description: 2000,
  affectedPublic: 160,
  expectedOutcome: 600,
  meetingCadence: 120,
  offer: 200,
  maxOffers: 6,
  maxReferences: 3,
  answer: 1000,
} as const;

export const EMPTY_DRAFT: DemandDraft = {
  title: '',
  problem: '',
  description: '',
  affectedPublic: '',
  expectedOutcome: '',
  skills: [],
  constraints: [],
  meetingCadence: '',
  offers: [],
  references: [],
};

/** As perguntas que a organização responde. Os nomes são os mesmos do formulário. */
export const DEMAND_QUESTIONS = {
  description: 'O que acontece hoje?',
  affectedPublic: 'Quem sofre com isso?',
  expectedOutcome: 'O que ajudaria?',
  offers: 'O que vocês podem oferecer à turma?',
} as const;

/** O que falta para enviar à análise. Lista vazia quando dá para enviar. */
export const missingForReview = (draft: DemandDraft): string[] => {
  const missing: string[] = (['description', 'affectedPublic', 'expectedOutcome'] as const)
    .filter((field) => !draft[field].trim())
    .map((field) => DEMAND_QUESTIONS[field]);
  if (!draft.offers.some((offer) => offer.trim())) missing.push(DEMAND_QUESTIONS.offers);
  return missing;
};

const TITLE_WORDS = 8;

/** O título vem da análise. Até lá, a demanda é chamada pelas primeiras palavras do que a organização contou. */
export const submissionTitle = ({ title, description = '' }: { title: string; description?: string }) => {
  if (title.trim()) return title.trim();
  const words = description.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Demanda sem nome';
  return `${words.slice(0, TITLE_WORDS).join(' ')}${words.length > TITLE_WORDS ? '...' : ''}`;
};

export const isTriageQuestion = (review?: SubmissionReview) => review !== undefined && review.kind !== 'blocked';

/** Em análise o texto não muda; rascunho e demanda devolvida voltam para a organização. */
export const canEditSubmission = (submission: Pick<DemandSubmission, 'stage'>) => submission.stage !== 'in-review';

/** Só rascunho pode ser apagado: o que já foi enviado fica registrado. */
export const canDeleteSubmission = (submission: Pick<DemandSubmission, 'stage'>) => submission.stage === 'draft';

/** Onde o pedido da organização está, do rascunho à conclusão do projeto. */
export type OrgDemandStage = SubmissionStage | 'open' | 'in-project' | 'done';

/** A demanda publicada que virou projeto passa a "concluída" quando o projeto encerra. */
export const publishedStage = (demand: Pick<Demand, 'status'>, projectMilestones?: Milestone[]): OrgDemandStage => {
  if (demand.status !== 'in-project') return demand.status;
  return projectMilestones && projectStage(projectMilestones) === 'done' ? 'done' : 'in-project';
};

export const unansweredQuestions = (demand: Pick<Demand, 'questions'>) => demand.questions.filter((question) => question.replies.length === 0);
