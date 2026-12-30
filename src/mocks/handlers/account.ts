import { MAX_COURSES_PER_TEACHER } from '@/domain/courses';
import type { Account, AccountCourse } from '@/domain/types';
import type { ApiUserResponse, LoginPayload, SignupPayload } from '@/features/auth/types';
import { db, RuleError } from '../db';
import { CALENDAR, CALENDAR_WITHOUT_DATES, EMAIL_WITHOUT_DATES } from '../seed/calendar';
import { checkLogin, checkPasswordRules, isRegistered, resetAccess, sendCode, verifyCode, type CodeSent } from './access';
import { findCourses } from './courseCatalog';
import { checkTermsAcceptance } from './terms';

const INSTITUTIONAL_EMAIL = /@(cin\.)?ufpe\.br$/i;

export const DEMO_TOKEN = 'demo-token';

/** Qualquer e-mail institucional entra na conta de demonstração. */
export const login = ({ email, password }: LoginPayload) => {
  if (!INSTITUTIONAL_EMAIL.test(email.trim())) throw new RuleError('Use seu e-mail @ufpe.br ou @cin.ufpe.br.');
  checkLogin('docente', email, password);
  db.calendar = structuredClone(email.trim().toLowerCase() === EMAIL_WITHOUT_DATES ? CALENDAR_WITHOUT_DATES : CALENDAR);
  return DEMO_TOKEN;
};

const isInstitutional = (email: string) => INSTITUTIONAL_EMAIL.test(email.trim());

const checkCourseKeys = (courseKeys: string[]) => {
  if (courseKeys.length === 0) throw new RuleError('Escolha pelo menos uma cadeira.');
  if (courseKeys.length > MAX_COURSES_PER_TEACHER) throw new RuleError(`Escolha no máximo ${MAX_COURSES_PER_TEACHER} cadeiras.`);
  if (new Set(courseKeys).size !== courseKeys.length) throw new RuleError('Uma cadeira aparece mais de uma vez na escolha.');
  findCourses(courseKeys);
};

/** As regras do cadastro do docente, conferidas antes de mandar o código e de novo ao criar a conta. */
const checkSignup = ({ name, email, department, courseKeys, password, acceptedTermsVersion }: SignupPayload) => {
  if (!name.trim()) throw new RuleError('Informe seu nome.');
  if (!isInstitutional(email)) throw new RuleError('Use seu e-mail @ufpe.br ou @cin.ufpe.br.');
  if (isRegistered('docente', email)) throw new RuleError('Este e-mail já tem conta. Entre com ele ou use "Esqueci minha senha".');
  if (!department.trim()) throw new RuleError('Informe seu departamento.');
  checkCourseKeys(courseKeys);
  checkPasswordRules(password);
  checkTermsAcceptance(acceptedTermsVersion);
};

/** Quem está entrando, como o `/auth/me` da API. Na demonstração, a conta nova já entra aprovada. */
export const getMe = (): ApiUserResponse => ({
  id: 'demo-docente',
  email: db.account.email,
  role: 'PROFESSOR',
  name: db.account.name,
  signupStatus: db.account.signupStatus,
});

/** Etapa 1 do cadastro: confere os dados e manda o código para o e-mail institucional. */
export const requestSignupCode = (payload: SignupPayload): CodeSent => {
  checkSignup(payload);
  return sendCode('cadastro', 'docente', payload.email);
};

/** Pedido de senha nova: o código vai para o e-mail institucional. */
export const requestPasswordReset = (email: string): CodeSent => {
  if (!isInstitutional(email)) throw new RuleError('Use seu e-mail @ufpe.br ou @cin.ufpe.br.');
  return sendCode('senha', 'docente', email);
};

/** Etapa 2 do cadastro: com o código certo, guarda nome, e-mail, departamento e cadeiras e já entra no portal. */
export const signup = (payload: SignupPayload, code: string) => {
  checkSignup(payload);
  verifyCode('cadastro', 'docente', payload.email, code);
  const { name, email, department, courseKeys, password } = payload;
  // Conta nova: nada da conta anterior (foto, telefone) passa para ela. Não há quem valide na demonstração, então entra aprovada.
  db.account = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    department: department.trim(),
    phone: '',
    tutorialSeen: false,
    signupStatus: 'APPROVED',
    courses: findCourses(courseKeys).map((course) => ({ ...course, status: 'APPROVED' as const })),
  };
  resetAccess('docente', email, password);
  return DEMO_TOKEN;
};

export const getAccount = (): Account => db.account;

/**
 * A lista é a escolha completa, como na API: cadeira aprovada não sai. Na demonstração
 * não há quem valide, então a cadeira que entra já entra aprovada.
 */
export const updateCourses = (courseKeys: string[]): Account => {
  checkCourseKeys(courseKeys);
  const approved = (db.account.courses ?? []).filter((course) => course.status === 'APPROVED');
  const added: AccountCourse[] = findCourses(courseKeys)
    .filter((course) => !approved.some((kept) => kept.key === course.key))
    .map((course) => ({ ...course, status: 'APPROVED' as const }));
  const courses = [...approved, ...added];
  if (courses.length > MAX_COURSES_PER_TEACHER) throw new RuleError(`Escolha no máximo ${MAX_COURSES_PER_TEACHER} cadeiras.`);
  db.account = { ...db.account, courses, signupStatus: db.account.signupStatus === 'REJECTED' ? 'PENDING' : db.account.signupStatus };
  return db.account;
};

export const updateAccount = (patch: Partial<Omit<Account, 'email' | 'signupStatus' | 'courses'>>): Account => {
  if (patch.name !== undefined && !patch.name.trim()) throw new RuleError('Informe seu nome.');
  if (patch.photo && !patch.photo.startsWith('data:image/')) throw new RuleError('A foto precisa ser uma imagem.');
  Object.assign(db.account, patch);
  return db.account;
};

export const getCalendar = () => db.calendar;
