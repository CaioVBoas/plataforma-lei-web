/**
 * Entidades do produto, compartilhadas pelo backend simulado e pelas telas.
 * O modelo completo e as regras estão em docs/fluxos.md.
 */
import type { CourseOption } from './courses';

/** Data no formato do input date, "2026-09-12". Fica em ISO para ordenar e comparar sem conversão. */
export type IsoDate = string;

export interface SemesterCalendar {
  id: string;
  startsAt: IsoDate;
  /** Nulas quando as datas são definidas em cada turma. */
  endsAt: IsoDate | null;
  linkDeadline: IsoDate | null;
  midtermAt: IsoDate | null;
  finalAt: IsoDate | null;
  /** Data de referência. Na demonstração fica fixa para os prazos fazerem sentido. */
  today: IsoDate;
}

export interface OrganizationRef {
  id: string;
  name: string;
  type: string;
  /** Logo que a própria organização envia, como data URL. Sem ela, o monograma com a inicial. */
  logo?: string;
}

/** Só aparece para quem já tem projeto com a organização (regra 6 do docs/fluxos.md). */
export interface OrganizationContact {
  focalName: string;
  focalRole: string;
  email: string;
  channel: string;
}

export interface OrganizationHistoryEntry {
  title: string;
  semester: string;
  disciplineName: string;
  teacherName: string;
  /** Texto do encerramento do projeto (regra 10): o que ficou com a organização. */
  result: string;
  adoption?: OutcomeAdoption;
  /** A organização disse que recebeu. O recado dela não entra no histórico. */
  deliveryConfirmed?: boolean;
}

export interface Organization extends OrganizationRef {
  location: string;
  about: string;
  audience: string;
  site: string;
  meetingCadence: string;
  onSiteVisit: string;
  history: OrganizationHistoryEntry[];
  /** Capa que a própria organização envia, como data URL. Sem ela, a capa do acervo. */
  cover?: string;
}

export type ScopeFit = 'fits' | 'needs-cut';

/**
 * Em que altura do curso a turma está. A demanda não pode pedir mais do que a
 * turma dá conta (RN-03 do levantamento de requisitos).
 */
export type CourseLevel = 'intro' | 'intermediate' | 'advanced';

/** O que pesa na rotina da disciplina antes de aceitar. */
export type DemandConstraint = 'on-site' | 'sensitive-data' | 'confidential';

/** Hora de uma mensagem, "HH:MM", no relógio de quem escreveu. */
export type ClockTime = string;

/** Uma resposta da organização a uma pergunta. Pode haver várias: completar, corrigir, mandar um detalhe depois. */
export interface QuestionReply {
  id: string;
  text: string;
  at: IsoDate;
  time: ClockTime;
  /** "Nome, Organização". */
  by: string;
  /** A resposta reescrita por IA em linguagem técnica. Só para o docente, e só quando muda algo de fato. */
  technicalText?: string;
}

/**
 * Pergunta do docente à organização antes de decidir. A organização responde
 * no portal dela, quantas vezes quiser; pergunta e respostas ficam na demanda
 * para quem vier depois.
 */
export interface DemandQuestion {
  id: string;
  teacherName: string;
  /** Calculado pelo backend a partir de quem pergunta. */
  mine: boolean;
  askedAt: IsoDate;
  askedTime: ClockTime;
  text: string;
  /** Da mais antiga para a mais nova. Vazia enquanto espera resposta. */
  replies: QuestionReply[];
}

/** Indicação de uma demanda a um docente, pelo L.E.I. ou pela sugestão automática forte ou boa: ele chega pelo e-mail direto nela. */
export interface DemandInvitation {
  /** E-mail do docente indicado: só ele vê a indicação. */
  to: string;
  from: string;
  message: string;
  sentAt: IsoDate;
  /** Criada pela sugestão automática: não tem pessoa remetente. */
  automatic?: boolean;
}

/** No cardápio, ou fora dele porque a organização está no limite de turmas. */
export type DemandStatus = 'open' | 'full';

/** Solução parecida que já existe, para a turma não começar do zero. */
export interface Reference {
  name: string;
  description: string;
  url: string;
}

/** Pergunta da análise à organização e a resposta. Fica fora do texto da demanda. */
export interface Clarification {
  question: string;
  answer: string;
}

export type MatchStrength = 'strong' | 'good' | 'weak';

/** Sugestão automática da turma do docente que mais combina com a demanda, calculada pela API. */
export interface DemandSuggestion {
  disciplineId: string;
  strength: MatchStrength;
  /** Uma frase que cita algo concreto do que a turma estuda. */
  reason: string;
}

export interface Demand {
  id: string;
  organization: OrganizationRef;
  /** Nome curto, como a demanda é chamada no dia a dia. */
  title: string;
  /** O problema em uma frase, do ponto de vista de quem sofre com ele. */
  problem: string;
  description: string;
  affectedPublic: string;
  skills: string[];
  level: CourseLevel;
  constraints: DemandConstraint[];
  scopeFit: ScopeFit;
  scopeNote: string;
  /** O que a organização disse que ajudaria. Só a demanda enviada pelo formulário curto tem. */
  expectedOutcome?: string;
  meetingCadence: string;
  /** O que a organização põe na mesa: dados, visita, tempo da equipe. */
  offers: string[];
  publishedAt: IsoDate;
  status: DemandStatus;
  /** O docente pediu aviso para quando a demanda voltar ao cardápio. */
  watching: boolean;
  references: Reference[];
  questions: DemandQuestion[];
  clarifications?: Clarification[];
  /** Sem ela (ainda não calculada ou IA fora do ar), vale a contagem de competências. */
  match?: DemandSuggestion;
  /** O que a análise acha que pode atrapalhar a turma, inclusive o que ficou sem resposta. */
  risks?: string[];
  /** Condições que a organização contou no texto, como "só aos sábados". */
  limitations?: string[];
  /** Só vem para o docente indicado. */
  invitation?: DemandInvitation;
  /** A proposta em aberto do docente que está lendo. Proposta de colega não aparece. */
  myProposal?: { id: string; stage: ProposalStage };
}

/** Docente que divide a disciplina e os projetos dela. */
export interface CoTeacher {
  email: string;
  /** Vazio enquanto o convite não foi aceito. */
  name?: string;
}

export interface ClassDates {
  /** Depois desta data nenhuma demanda nova entra na turma. */
  linkDeadline: IsoDate;
  midtermAt: IsoDate;
  finalAt: IsoDate;
  endsAt: IsoDate;
}

export interface Discipline {
  id: string;
  /** A cadeira do catálogo. Nula nas turmas cadastradas antes dele. */
  courseKey: string | null;
  /** As que valem para a turma. Nulas quando falta alguma. */
  dates: ClassDates | null;
  name: string;
  code: string;
  semester: string;
  level: CourseLevel;
  students: number;
  teamSize: number;
  /** Quem divide a disciplina com o docente. Todos veem e editam os projetos dela. */
  coTeachers: CoTeacher[];
  /** O que a disciplina trabalha. É a base da compatibilidade com as demandas. */
  skills: string[];
}

export type MilestoneId = 'plan' | 'kickoff' | 'sigaa' | 'midterm' | 'final' | 'closing';

export interface Milestone {
  id: MilestoneId;
  dueAt: IsoDate;
  doneAt?: IsoDate;
  note?: string;
}

export interface PlanSection {
  title: string;
  /** Limite de caracteres do campo correspondente no SIGAA. */
  limit: number;
  text: string;
}

export interface WorkloadRow {
  activity: string;
  hours: number;
  participants: string;
}

export type OutcomeAdoption = 'in-use' | 'partial' | 'not-used';

export interface ProjectOutcome {
  summary: string;
  adoption: OutcomeAdoption;
}

/**
 * Onde a proposta está. Proposta e projeto são o mesmo registro: é "projeto"
 * depois do registro no SIGAA. Recusada e desistida ficam guardadas.
 */
export type ProposalStage = 'sent' | 'negotiating' | 'registered' | 'refused' | 'withdrawn';

/** Os dois lados de uma proposta. */
export type Party = 'teacher' | 'organization';

export interface Project {
  id: string;
  demandId: string;
  title: string;
  organization: OrganizationRef;
  contact: OrganizationContact;
  disciplineId: string;
  disciplineName: string;
  semester: string;
  teams: number;
  /** O dia em que a proposta foi enviada. */
  createdAt: IsoDate;
  stage: ProposalStage;
  /** O recado do docente junto da proposta. */
  message?: string;
  /** Quem recusou ou desistiu, e o motivo, se disse. */
  endedBy?: Party;
  endReason?: string;
  /** A organização excluiu a conta. Só o docente recebe, em qualquer estado. */
  organizationDeparted?: boolean;
  /** O docente saiu e a turma ficou sem outro docente: o projeto registrado fica pausado e a demanda volta ao cardápio. */
  pausedAt?: IsoDate;
  /** Vazio enquanto a organização não aceita: as etapas e o plano nascem no aceite. */
  milestones: Milestone[];
  plan: PlanSection[];
  workload: WorkloadRow[];
  sigaaCode?: string;
  outcome?: ProjectOutcome;
  /** Só depois do encerramento, quando a organização confirma que recebeu. */
  deliveryConfirmedAt?: IsoDate;
  /** O recado dela ao docente da turma. */
  deliveryComment?: string;
}

/** Situação do cadastro do docente: enquanto não for APPROVED, o portal fica fechado. */
export type SignupStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** Uma cadeira escolhida pelo docente, com a situação dela: cada cadeira é conferida por separado. */
export interface AccountCourse extends CourseOption {
  status: SignupStatus;
}

export interface Account {
  name: string;
  email: string;
  department: string;
  phone: string;
  /** Foto de perfil, já reduzida no navegador. Sem ela, aparecem as iniciais. */
  photo?: string;
  /** Enquanto for falso, o Início convida para o tutorial. */
  tutorialSeen: boolean;
  signupStatus?: SignupStatus;
  /** As cadeiras que o docente escolheu, cada uma com a situação dela. */
  courses?: AccountCourse[];
}

/** Quem usa o portal em nome de uma organização parceira. */
export interface OrgAccount {
  organizationId: string;
  name: string;
  email: string;
  /** Cargo na organização. */
  position: string;
  phone: string;
  /** Já abriu ou dispensou o Como funciona: o convite some do Início. */
  tutorialSeen?: boolean;
  /** Já disse com quantas turmas quer trabalhar. O número não volta para a tela. */
  classLimitDefined: boolean;
}

/**
 * Uma demanda antes do cardápio. A organização responde só `description`,
 * `affectedPublic`, `expectedOutcome` e `offers`. Os outros campos vêm da
 * análise ou de demandas antigas, e precisam ser preservados ao salvar.
 */
export interface DemandDraft {
  title: string;
  problem: string;
  description: string;
  affectedPublic: string;
  /** O que já ajudaria ao fim de um semestre. Na análise vira o "O que cabe no semestre". */
  expectedOutcome: string;
  skills: string[];
  constraints: DemandConstraint[];
  meetingCadence: string;
  offers: string[];
  references: Reference[];
}

/** Rascunho, em análise ou devolvida para a organização. Aprovada, vira uma demanda do cardápio. */
export type SubmissionStage = 'draft' | 'in-review' | 'needs-changes';

export interface SubmissionReview {
  note: string;
  by: string;
  at: IsoDate;
  /** `question`, ou ausente: falta uma informação. `blocked`: não pôde ser publicada. */
  kind?: 'question' | 'blocked';
}

export interface DemandSubmission extends DemandDraft {
  id: string;
  organization: OrganizationRef;
  stage: SubmissionStage;
  updatedAt: IsoDate;
  submittedAt?: IsoDate;
  clarifications?: Clarification[];
  /** Presente quando a demanda voltou: com uma pergunta ou com o motivo de não ter sido publicada. */
  review?: SubmissionReview;
}

/** Um pedido da organização para mudar o combinado. */
export interface AdjustmentRequest {
  id: string;
  text: string;
  createdAt: IsoDate;
  resolvedAt?: IsoDate;
}

export type PanelField = 'scope' | 'deliverables' | 'kickoff' | 'midterm' | 'final';

/** Uma linha do histórico. Guarda o lado que mudou, nunca o nome da pessoa. */
export interface PanelChange {
  id: string;
  at: IsoDate;
  side: Party;
  field: PanelField;
  before: string;
  after: string;
}

/** O combinado de uma turma aceita, que docente e organização editam. */
export interface ProjectPanel {
  version: number;
  editable: boolean;
  scope: string;
  deliverables: string;
  /** Os prazos das três etapas feitas com a organização. */
  calendar: { kickoff: IsoDate; midterm: IsoDate; final: IsoDate };
  requests: AdjustmentRequest[];
  history: PanelChange[];
}
