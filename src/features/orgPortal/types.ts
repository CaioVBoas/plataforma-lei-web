import type { OrgDemandStage } from '@/domain/submission';
import type {
  Demand,
  DemandDraft,
  DemandSubmission,
  IsoDate,
  Milestone,
  Organization,
  OrganizationContact,
  OrgAccount,
  Party,
  ProjectOutcome,
  ProposalStage,
  SubmissionReview,
} from '@/domain/types';

/** Um pedido da organização na lista: rascunho, em análise, no cardápio, em projeto ou concluído. */
export interface OrgDemandSummary {
  id: string;
  title: string;
  problem: string;
  /** "O que acontece hoje?", para chamar a demanda que ainda não tem título. */
  description?: string;
  stage: OrgDemandStage;
  /** Último movimento: edição do rascunho, envio, publicação. */
  date: IsoDate;
  unanswered: number;
  /** Os projetos que a demanda já teve, o mais recente primeiro. */
  projectIds: string[];
  projects: OrgProjectSummary[];
  /** Propostas esperando a resposta da organização. */
  proposals: OrgProposalSummary[];
  /** Demanda publicada: se os docentes a veem no cardápio. Falso no limite de turmas. */
  onMenu?: boolean;
  review?: SubmissionReview;
  /** A demanda saiu da plataforma; resta o projeto. */
  archived?: boolean;
}

/** Projeto visto pela organização: as etapas e quem é o docente, sem o plano interno da disciplina. */
export interface OrgProjectSummary {
  id: string;
  demandId: string;
  title: string;
  disciplineName: string;
  semester: string;
  teams: number;
  teacherName: string;
  createdAt: IsoDate;
  stage: ProposalStage;
  endedBy?: Party;
  endReason?: string;
  /** O docente saiu e o projeto ficou pausado; a demanda já voltou ao cardápio. */
  pausedAt?: IsoDate;
  milestones: Milestone[];
  outcome?: ProjectOutcome;
  deliveryConfirmedAt?: IsoDate;
  deliveryComment?: string;
}

/** Antes do aceite a organização vê quem propõe e o que escreveu, sem contato. */
export type OrgProposalSummary = Pick<OrgProjectSummary, 'id' | 'demandId' | 'disciplineName' | 'semester' | 'teams' | 'teacherName' | 'createdAt'> & {
  message?: string;
  /** Lugares livres antes deste aceite. Ausente quando não há limite definido. */
  slotsLeft?: number;
};

export interface OrgProjectDetail extends OrgProjectSummary {
  teacherEmail: string;
  teacherPhone?: string;
  /** Colegas que dividem a disciplina. */
  coTeachers: string[];
  /** A demanda que originou o projeto, quando ainda está na plataforma. */
  hasDemand: boolean;
}

export type OrgDemandDetail =
  | { kind: 'submission'; stage: OrgDemandStage; submission: DemandSubmission }
  | { kind: 'published'; stage: OrgDemandStage; demand: Demand; onMenu: boolean; projects: OrgProjectSummary[]; proposals: OrgProposalSummary[] };

export interface OrgProfile {
  organization: Organization;
  contact: OrganizationContact;
}

/** O nome e o histórico não mudam por aqui: o nome passa pelo L.E.I. e o histórico vem dos projetos. */
export type OrgProfileInput = Omit<Organization, 'id' | 'name' | 'history' | 'logo' | 'cover'> & { contact: OrganizationContact };

/** Logo e capa mudam na hora, sem esperar o Salvar do formulário. Texto vazio remove. */
export type OrgImagesInput = Partial<Pick<Organization, 'logo' | 'cover'>>;

export type OrgAccountInput = Pick<OrgAccount, 'name' | 'position' | 'phone'>;

export interface SaveDraftPayload {
  id?: string;
  draft: DemandDraft;
}

/** Enviar exige o consentimento, que o servidor registra com data e versão do texto. */
export interface SubmitDemandPayload extends SaveDraftPayload {
  consent: boolean;
}

export interface OrgSignupPayload {
  organizationName: string;
  organizationType: string;
  location: string;
  classLimit: number;
  name: string;
  position: string;
  email: string;
  password: string;
  acceptedTermsVersion: string;
}
