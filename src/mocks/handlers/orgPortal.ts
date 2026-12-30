import { classLimitProblem, slotsLeft } from '@/domain/classLimit';
import { DELETED_PROFESSOR_NAME } from '@/domain/deletedAccount';
import {
  canDeleteSubmission,
  canEditSubmission,
  isTriageQuestion,
  missingForReview,
  SUBMISSION_LIMITS,
  submissionTitle,
  unansweredQuestions,
} from '@/domain/submission';
import type { Demand, DemandDraft, DemandSubmission, OrgAccount, Project } from '@/domain/types';
import type { LoginPayload } from '@/features/auth/types';
import type {
  OrgAccountInput,
  OrgDemandDetail,
  OrgDemandSummary,
  OrgImagesInput,
  OrgProfile,
  OrgProfileInput,
  OrgProjectDetail,
  OrgProjectSummary,
  OrgProposalSummary,
  OrgSignupPayload,
  SaveDraftPayload,
  SubmitDemandPayload,
} from '@/features/orgPortal/types';
import { normalizeText } from '@/utils/format';
import { db, findOrThrow, NotFoundError, RuleError, type DemandRecord } from '../db';
import { withUsage } from './disciplines';
import { checkLogin, checkPasswordRules, isRegistered, resetAccess, sendCode, verifyCode, type CodeSent } from './access';
import { checkTermsAcceptance } from './terms';
import { conversationOf, nextTime } from '@/domain/questions';
import { canConfirmDelivery, DELIVERY_COMMENT_LIMIT, isAccepted, isOngoing } from '@/domain/projectLifecycle';
import { isLinkWindowOpen } from '@/domain/calendar';
import { effectiveDates } from '@/domain/classDates';
import { classLimitOf, isOnMenu, projectsOfDemand, projectsOfOrganization } from './demandView';
import { endProposal, startProject } from './projects';
import { ORG_ACCOUNT_WITHOUT_LIMIT, ORG_WITHOUT_LIMIT } from '../seed/orgAccount';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ORG_DEMO_TOKEN = 'demo-org-token';

const myOrganization = () => findOrThrow(db.organizations, db.orgAccount.organizationId, 'Organização não encontrada.');

const myOrganizationRef = () => {
  const { id, name, type } = myOrganization();
  return { id, name, type };
};

const isMine = (item: { organization: { id: string } }) => item.organization.id === db.orgAccount.organizationId;

/** O e-mail da conta sem limite abre a conta dela; saindo dela, qualquer outro volta à anterior. */
const switchDemoAccount = (email: string) => {
  const typed = email.trim().toLowerCase();
  const spareEmail = ORG_ACCOUNT_WITHOUT_LIMIT.email;
  const leaving = db.orgAccount.email === spareEmail && typed !== spareEmail;
  if (db.spareOrgAccount.email !== typed && !leaving) return;
  [db.orgAccount, db.spareOrgAccount] = [db.spareOrgAccount, db.orgAccount];
  if (!db.organizations.some((organization) => organization.id === db.orgAccount.organizationId)) {
    db.organizations.push(structuredClone(ORG_WITHOUT_LIMIT));
  }
};

/** Qualquer e-mail entra na conta de demonstração da organização. */
export const login = ({ email, password }: LoginPayload) => {
  if (!EMAIL.test(email.trim())) throw new RuleError('Informe um e-mail válido.');
  if (!password) throw new RuleError('Informe sua senha.');
  checkLogin('organizacao', email, password);
  switchDemoAccount(email);
  return ORG_DEMO_TOKEN;
};

const slugify = (text: string) =>
  normalizeText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Nome para comparar: sem maiúsculas, acentos nem espaços repetidos. */
const comparableName = (text: string) => normalizeText(text).trim().replace(/\s+/g, ' ');

/** As regras do cadastro da organização, conferidas antes de mandar o código e de novo ao criar a conta. */
const checkSignup = (payload: OrgSignupPayload) => {
  const organizationName = payload.organizationName.trim();
  if (!organizationName) throw new RuleError('Informe o nome da organização.');
  if (!payload.location.trim()) throw new RuleError('Informe onde a organização atua.');
  if (!payload.name.trim()) throw new RuleError('Informe seu nome.');
  if (!payload.position.trim()) throw new RuleError('Informe seu cargo ou papel.');
  if (!EMAIL.test(payload.email.trim())) throw new RuleError('Informe um e-mail válido.');
  if (isRegistered('organizacao', payload.email)) throw new RuleError('Este e-mail já tem conta. Entre com ele ou use "Esqueci minha senha".');
  checkPasswordRules(payload.password);
  const limitProblem = classLimitProblem(payload.classLimit);
  if (limitProblem) throw new RuleError(limitProblem);
  if (db.organizations.some((organization) => comparableName(organization.name) === comparableName(organizationName))) {
    throw new RuleError('Já existe um cadastro com o nome desta organização. Fale com o L.E.I.');
  }
  checkTermsAcceptance(payload.acceptedTermsVersion);
};

/** Etapa 1 do cadastro: confere os dados e manda o código para o e-mail. */
export const requestSignupCode = (payload: OrgSignupPayload): CodeSent => {
  checkSignup(payload);
  return sendCode('cadastro', 'organizacao', payload.email);
};

/** Pedido de senha nova: o código vai para o e-mail. */
export const requestPasswordReset = (email: string): CodeSent => {
  if (!EMAIL.test(email.trim())) throw new RuleError('Informe um e-mail válido.');
  return sendCode('senha', 'organizacao', email);
};

/** Etapa 2 do cadastro: com o código certo, cria o perfil com quem se cadastrou como ponto focal e já entra no portal. */
export const signup = (payload: OrgSignupPayload, code: string) => {
  checkSignup(payload);
  verifyCode('cadastro', 'organizacao', payload.email, code);
  const organizationName = payload.organizationName.trim();
  const name = payload.name.trim();
  const email = payload.email.trim().toLowerCase();

  const base = slugify(organizationName) || 'organizacao';
  const id = db.organizations.some((organization) => organization.id === base) ? `${base}-${db.organizations.length + 1}` : base;
  db.organizations.push({
    id,
    name: organizationName,
    type: payload.organizationType.trim(),
    location: payload.location.trim(),
    about: '',
    audience: '',
    site: '',
    meetingCadence: '',
    onSiteVisit: '',
    history: [],
    contact: { focalName: name, focalRole: payload.position.trim(), email, channel: 'E-mail' },
  });
  db.orgAccount = { organizationId: id, name, email, position: payload.position.trim(), phone: '', classLimit: payload.classLimit };
  resetAccess('organizacao', email, payload.password);
  return ORG_DEMO_TOKEN;
};

export const getAccount = (): OrgAccount => {
  const { classLimit, ...account } = db.orgAccount;
  return { ...account, classLimitDefined: classLimit !== null };
};

export const defineClassLimit = (classLimit: number) => {
  if (db.orgAccount.classLimit !== null) throw new RuleError('O limite de turmas já foi definido.');
  const problem = classLimitProblem(classLimit);
  if (problem) throw new RuleError(problem);
  db.orgAccount.classLimit = classLimit;
};

export const updateAccount = (input: OrgAccountInput): OrgAccount => {
  if (!input.name.trim()) throw new RuleError('Informe seu nome.');
  Object.assign(db.orgAccount, { name: input.name.trim(), position: input.position.trim(), phone: input.phone.trim() });
  return getAccount();
};

export const markTutorialSeen = (): OrgAccount => {
  db.orgAccount.tutorialSeen = true;
  return getAccount();
};

export const getProfile = (): OrgProfile => {
  const { contact, ...organization } = myOrganization();
  return { organization, contact };
};

/** O perfil é o mesmo que os docentes veem na página da organização. */
export const updateProfile = (input: OrgProfileInput): OrgProfile => {
  if (!input.contact.focalName.trim()) throw new RuleError('Informe quem é o ponto focal.');
  if (!EMAIL.test(input.contact.email.trim())) throw new RuleError('Informe um e-mail válido para o ponto focal.');
  const record = myOrganization();
  Object.assign(record, input, { contact: { ...input.contact, email: input.contact.email.trim() } });
  return getProfile();
};

/** Logo e capa chegam como data URL de imagem; texto vazio tira a imagem. */
export const updateImages = (input: OrgImagesInput): OrgProfile => {
  const record = myOrganization();
  for (const key of ['logo', 'cover'] as const) {
    const value = input[key];
    if (value === undefined) continue;
    if (value && !value.startsWith('data:image/')) throw new RuleError('Envie uma imagem.');
    record[key] = value || undefined;
  }
  return getProfile();
};

/** O docente da demonstração pode ter excluído a conta nesta mesma aba. */
const teacherContact = () => {
  const { name, email, phone } = db.account;
  if (db.access.docente.deletedEmail === email.toLowerCase()) return { name: DELETED_PROFESSOR_NAME, email: '', phone: undefined };
  return { name, email, phone: phone || undefined };
};

/**
 * Na demonstração há um docente só, dono de todos os projetos. As anotações
 * das etapas são do docente e não vão para a organização.
 */
const toProjectSummary = (project: Project): OrgProjectSummary => ({
  id: project.id,
  demandId: project.demandId,
  title: project.title,
  disciplineName: project.disciplineName,
  semester: project.semester,
  teams: project.teams,
  teacherName: teacherContact().name,
  createdAt: project.createdAt,
  stage: project.stage,
  endedBy: project.endedBy,
  endReason: project.endReason,
  pausedAt: project.pausedAt,
  milestones: project.milestones.map(({ note: _note, ...milestone }) => milestone),
  outcome: project.outcome,
  deliveryConfirmedAt: project.deliveryConfirmedAt,
  deliveryComment: project.deliveryComment,
});

const toProposalSummary = ({ id, demandId, disciplineName, semester, teams, createdAt, message }: Project): OrgProposalSummary => ({
  id,
  demandId,
  disciplineName,
  semester,
  teams,
  createdAt,
  message,
  teacherName: teacherContact().name,
  slotsLeft: slotsLeft(classLimitOf(db.orgAccount.organizationId), projectsOfOrganization(db.orgAccount.organizationId)),
});

const acceptedOfDemand = (demandId: string) => projectsOfDemand(demandId).filter(isAccepted);

const proposalsOfDemand = (demandId: string) =>
  projectsOfDemand(demandId)
    .filter((project) => project.stage === 'sent')
    .map(toProposalSummary);

const summarizeSubmission = (submission: DemandSubmission): OrgDemandSummary => ({
  id: submission.id,
  title: submission.title,
  description: submission.description,
  problem: submission.problem,
  stage: submission.stage,
  date: submission.review?.at ?? submission.updatedAt,
  unanswered: 0,
  projectIds: [],
  projects: [],
  proposals: [],
  review: submission.review,
});

const summarizeDemand = (demand: DemandRecord): OrgDemandSummary => {
  const projects = acceptedOfDemand(demand.id);
  const current = projects.find(isOngoing);
  const onMenu = isOnMenu(demand);
  return {
    id: demand.id,
    title: demand.title,
    problem: demand.problem,
    stage: current ? 'in-project' : 'open',
    onMenu,
    date: current?.createdAt ?? demand.publishedAt,
    unanswered: onMenu ? unansweredQuestions(demand).length : 0,
    projectIds: projects.map((project) => project.id),
    projects: projects.map(toProjectSummary),
    proposals: proposalsOfDemand(demand.id),
  };
};

/** Projetos antigos cuja demanda já saiu da plataforma: uma linha concluída, levando a eles. */
const summarizeArchived = (demandId: string): OrgDemandSummary => {
  const projects = acceptedOfDemand(demandId);
  const [latest] = projects;
  return {
    id: demandId,
    title: latest.title,
    problem: latest.outcome?.summary ?? '',
    stage: 'done',
    date: latest.createdAt,
    unanswered: 0,
    projectIds: projects.map((project) => project.id),
    projects: projects.map(toProjectSummary),
    proposals: [],
    archived: true,
  };
};

export const listDemands = (): OrgDemandSummary[] => {
  const archived = db.projects.filter((project) => isMine(project) && isAccepted(project) && !db.demands.some((demand) => demand.id === project.demandId));
  return [
    ...db.submissions.filter(isMine).map(summarizeSubmission),
    ...db.demands.filter(isMine).map(summarizeDemand),
    ...[...new Set(archived.map((project) => project.demandId))].map(summarizeArchived),
  ].sort((a, b) => b.date.localeCompare(a.date));
};

const findMySubmission = (id: string) => {
  const submission = db.submissions.find((candidate) => candidate.id === id && isMine(candidate));
  if (!submission) throw new NotFoundError('Demanda não encontrada.');
  return submission;
};

const findMyDemand = (id: string) => {
  const demand = db.demands.find((candidate) => candidate.id === id && isMine(candidate));
  if (!demand) throw new NotFoundError('Demanda não encontrada.');
  return demand;
};

/** A organização vê a própria demanda sem o que é do docente: indicação do L.E.I. e aviso de liberação. */
const forOrganization = ({ invitation: _invitation, takenByColleague, ...demand }: DemandRecord): Demand => ({
  ...demand,
  status: isOnMenu({ ...demand, takenByColleague }) ? 'open' : 'full',
  organization: { ...demand.organization, logo: myOrganization().logo },
  watching: false,
  // A versão técnica das respostas é só do docente.
  questions: demand.questions.map((question) => ({ ...question, replies: question.replies.map(({ technicalText: _technicalText, ...reply }) => reply) })),
});

export const getDemand = (id: string): OrgDemandDetail => {
  const submission = db.submissions.find((candidate) => candidate.id === id && isMine(candidate));
  if (submission) {
    return { kind: 'submission', stage: submission.stage, submission: { ...submission, organization: { ...submission.organization, logo: myOrganization().logo } } };
  }

  const demand = findMyDemand(id);
  return {
    kind: 'published',
    stage: projectsOfDemand(id).some(isOngoing) ? 'in-project' : 'open',
    demand: forOrganization(demand),
    onMenu: isOnMenu(demand),
    projects: acceptedOfDemand(id).map(toProjectSummary),
    proposals: proposalsOfDemand(id),
  };
};

/** Tira espaços e itens vazios e confere os limites de tamanho que o formulário também mostra. */
const cleanDraft = (draft: DemandDraft): DemandDraft => {
  const clean: DemandDraft = {
    title: draft.title.trim(),
    problem: draft.problem.trim(),
    description: draft.description.trim(),
    affectedPublic: draft.affectedPublic.trim(),
    expectedOutcome: draft.expectedOutcome.trim(),
    skills: [...new Set(draft.skills)],
    constraints: [...new Set(draft.constraints)],
    meetingCadence: draft.meetingCadence.trim(),
    offers: draft.offers.map((offer) => offer.trim()).filter(Boolean),
    references: draft.references
      .map((reference) => ({ name: reference.name.trim(), url: reference.url.trim(), description: reference.description.trim() }))
      .filter((reference) => reference.name || reference.url),
  };
  if (!clean.description) throw new RuleError('Escreva o que acontece hoje antes de guardar.');
  const tooLong = (['title', 'problem', 'description', 'affectedPublic', 'expectedOutcome', 'meetingCadence'] as const).find(
    (field) => clean[field].length > SUBMISSION_LIMITS[field],
  );
  if (tooLong) throw new RuleError('Um dos textos passou do tamanho máximo. Encurte e tente de novo.');
  if (clean.offers.length > SUBMISSION_LIMITS.maxOffers) throw new RuleError(`Liste até ${SUBMISSION_LIMITS.maxOffers} coisas que vocês oferecem.`);
  if (clean.references.length > SUBMISSION_LIMITS.maxReferences) throw new RuleError(`Indique até ${SUBMISSION_LIMITS.maxReferences} referências.`);
  if (clean.references.some((reference) => !reference.name || !/^https?:\/\/\S+\.\S+/.test(reference.url))) {
    throw new RuleError('Cada referência precisa de um nome e de um link que comece com http:// ou https://.');
  }
  return clean;
};

/** Salva o rascunho, novo ou existente. Demanda devolvida continua devolvida até ser reenviada. */
export const saveDraft = ({ id, draft }: SaveDraftPayload): DemandSubmission => {
  const clean = cleanDraft(draft);
  if (!id) {
    const submission: DemandSubmission = {
      id: `${slugify(submissionTitle(clean)).slice(0, 40) || 'demanda'}-${db.submissions.length + db.demands.length + 1}`,
      organization: myOrganizationRef(),
      stage: 'draft',
      updatedAt: db.calendar.today,
      ...clean,
    };
    db.submissions.push(submission);
    return submission;
  }
  const submission = findMySubmission(id);
  if (!canEditSubmission(submission)) throw new RuleError('Esta demanda está em análise e não pode ser editada agora.');
  Object.assign(submission, clean, { updatedAt: db.calendar.today });
  return submission;
};

const TRIAGE_DELAY_MS = 8000;

/**
 * Análise simulada, sem IA. Título, frase, competências e restrições são
 * refeitos a partir do texto: o que sobrou de uma versão antiga não é republicado.
 */
const publish = (id: string) => {
  const submission = db.submissions.find((candidate) => candidate.id === id && candidate.stage === 'in-review');
  if (!submission) return;
  const { meetingCadence } = findOrThrow(db.organizations, submission.organization.id, 'Organização não encontrada.');
  db.submissions = db.submissions.filter((candidate) => candidate !== submission);
  db.demands.unshift({
    id,
    organization: submission.organization,
    title: submissionTitle({ title: '', description: submission.description }),
    problem: submission.description.split(/(?<=[.!?])\s/)[0].slice(0, SUBMISSION_LIMITS.problem),
    description: submission.description,
    clarifications: submission.clarifications,
    affectedPublic: submission.affectedPublic,
    skills: ['Levantamento de requisitos', 'Engenharia de software'],
    level: 'intermediate',
    constraints: [],
    scopeFit: 'fits',
    scopeNote: submission.expectedOutcome,
    expectedOutcome: submission.expectedOutcome,
    meetingCadence,
    offers: submission.offers,
    publishedAt: db.calendar.today,
    watching: false,
    references: submission.references,
    questions: [],
  });
};

const sendToTriage = (submission: DemandSubmission) => {
  submission.stage = 'in-review';
  submission.submittedAt = db.calendar.today;
  submission.review = undefined;
  setTimeout(() => publish(submission.id), TRIAGE_DELAY_MS);
};

/** Enviar é salvar e passar para a análise, desde que a demanda esteja completa. */
export const submitForReview = ({ consent, ...payload }: SubmitDemandPayload): DemandSubmission => {
  if (!consent) throw new RuleError('Marque a caixa de consentimento para enviar.');
  const submission = saveDraft(payload);
  const missing = missingForReview(submission);
  if (missing.length > 0) throw new RuleError(`Falta preencher: ${missing.join(', ')}.`);
  sendToTriage(submission);
  return submission;
};

/** A resposta fica guardada junto da pergunta, fora do texto da demanda, e a análise recomeça. */
export const answerTriage = (id: string, answer: string, consent: boolean) => {
  if (!consent) throw new RuleError('Marque a caixa de consentimento para enviar.');
  const submission = findMySubmission(id);
  const { review } = submission;
  if (submission.stage !== 'needs-changes' || !review || !isTriageQuestion(review)) throw new RuleError('Não há pergunta esperando resposta.');
  const text = answer.trim();
  if (!text) throw new RuleError('Escreva a resposta.');
  if (text.length > SUBMISSION_LIMITS.answer) throw new RuleError(`A resposta passa de ${SUBMISSION_LIMITS.answer} caracteres.`);
  submission.clarifications = [...(submission.clarifications ?? []), { question: review.note, answer: text }];
  submission.updatedAt = db.calendar.today;
  sendToTriage(submission);
};

export const deleteDraft = (id: string) => {
  const submission = findMySubmission(id);
  if (!canDeleteSubmission(submission)) throw new RuleError('Só rascunho pode ser excluído.');
  db.submissions = db.submissions.filter((candidate) => candidate.id !== id);
  return { id };
};

/**
 * Mais uma resposta a uma pergunta, sem limite: a organização pode completar
 * ou corrigir o que disse. Aparece na hora para todos os docentes que abrirem
 * a demanda, com data e hora.
 */
export const answerQuestion = ({ demandId, questionId, text }: { demandId: string; questionId: string; text: string }): Demand => {
  const demand = findMyDemand(demandId);
  const answer = text.trim();
  if (!answer) throw new RuleError('Escreva a resposta.');
  if (answer.length > SUBMISSION_LIMITS.answer) throw new RuleError(`A resposta passa de ${SUBMISSION_LIMITS.answer} caracteres. Divida em duas mensagens.`);
  if (!isOnMenu(demand)) throw new RuleError('A demanda está fora do cardápio. Com turma aceita, falem direto com o docente.');
  const question = demand.questions.find((candidate) => candidate.id === questionId);
  if (!question) throw new NotFoundError('Pergunta não encontrada.');
  const today = db.calendar.today;
  question.replies.push({
    id: `${question.id}-r${question.replies.length + 1}`,
    text: answer,
    at: today,
    time: nextTime(today, conversationOf(demand.questions).map((message) => message.stamp)),
    by: `${db.orgAccount.name}, ${demand.organization.name}`,
  });
  return forOrganization(demand);
};

/** As demandas publicadas que já receberam perguntas, primeiro as que esperam resposta. */
export const listQuestionDemands = (): Demand[] =>
  db.demands
    .filter((demand) => isMine(demand) && demand.questions.length > 0)
    .map(forOrganization)
    // Primeiro as que esperam resposta; entre elas, a do movimento mais recente.
    .sort(
      (a, b) =>
        Number(unansweredQuestions(b).length > 0) - Number(unansweredQuestions(a).length > 0) ||
        (conversationOf(b.questions).at(-1)?.stamp ?? '').localeCompare(conversationOf(a.questions).at(-1)?.stamp ?? ''),
    );

export const listProjects = (): OrgProjectSummary[] =>
  db.projects
    .filter((project) => isMine(project) && isAccepted(project))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toProjectSummary);

export const getProject = (id: string): OrgProjectDetail => {
  const project = db.projects.find((candidate) => candidate.id === id && isMine(candidate) && isAccepted(candidate));
  if (!project) throw new NotFoundError('Projeto não encontrado.');
  const discipline = db.disciplines.find((candidate) => candidate.id === project.disciplineId);
  return {
    ...toProjectSummary(project),
    teacherEmail: teacherContact().email,
    teacherPhone: teacherContact().phone,
    coTeachers: (discipline?.coTeachers ?? []).map((coTeacher) => coTeacher.name ?? coTeacher.email),
    hasDemand: db.demands.some((demand) => demand.id === project.demandId),
  };
};

const findMyProposal = (id: string) => {
  const project = db.projects.find((candidate) => candidate.id === id && isMine(candidate));
  if (!project) throw new NotFoundError('Proposta não encontrada.');
  return project;
};

export const acceptProposal = (id: string) => {
  const project = findMyProposal(id);
  const record = db.disciplines.find((candidate) => candidate.id === project.disciplineId);
  const dates = record ? withUsage(record).dates : effectiveDates(undefined, db.calendar);
  if (dates && !isLinkWindowOpen({ dates }, db.calendar.today)) throw new RuleError('O prazo semestral para vincular projetos já encerrou.');
  startProject(project);
};

export const refuseProposal = (id: string, reason?: string) => endProposal(findMyProposal(id), 'refuse', 'organization', reason);

export const withdrawFromProject = (id: string, reason?: string) => endProposal(findMyProposal(id), 'withdraw', 'organization', reason);

export const confirmDelivery = (id: string, comment?: string) => {
  const project = findMyProposal(id);
  if (!isAccepted(project)) throw new NotFoundError('Projeto não encontrado.');
  if (project.deliveryConfirmedAt) throw new RuleError('A entrega deste projeto já foi confirmada.');
  if (!canConfirmDelivery(project)) throw new RuleError('A entrega só pode ser confirmada depois que o projeto encerra.');
  const note = comment?.trim();
  if (note && note.length > DELIVERY_COMMENT_LIMIT) throw new RuleError(`O recado passa de ${DELIVERY_COMMENT_LIMIT} caracteres.`);
  Object.assign(project, { deliveryConfirmedAt: db.calendar.today, deliveryComment: note || undefined });
};
