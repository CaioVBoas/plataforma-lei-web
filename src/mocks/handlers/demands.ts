import { isOngoing } from '@/domain/projectLifecycle';
import type { Demand } from '@/domain/types';
import type { DemandDetail } from '@/features/demands/types';
import { db, findOrThrow, RuleError } from '../db';
import { forTeacher, isOnMenu, projectsOfDemand } from './demandView';
import { conversationOf, nextTime } from '@/domain/questions';

const MENU_ORDER = { strong: 0, good: 1, none: 2, weak: 3 } as const;

const findDemand = (id: string) => findOrThrow(db.demands, id, 'Demanda não encontrada.');

/** Organização no limite de turmas tira as demandas dela do cardápio (regra 3). */
export const listMenu = (): Demand[] =>
  db.demands
    .filter(isOnMenu)
    .map(forTeacher)
    // Como a API: forte, boa, sem cálculo e fraca; no empate, a publicada há menos tempo.
    .sort((a, b) => MENU_ORDER[a.match?.strength ?? 'none'] - MENU_ORDER[b.match?.strength ?? 'none'] || b.publishedAt.localeCompare(a.publishedAt));

/** Quem chega por link a uma demanda fora do cardápio ainda a lê e pode pedir aviso. */
export const getDemand = (id: string): DemandDetail => {
  const demand = findDemand(id);
  const { contact: _contact, ...organization } = findOrThrow(db.organizations, demand.organization.id, 'Organização não encontrada.');
  return { demand: forTeacher(demand), organization };
};

export const toggleWatch = (id: string): Demand => {
  const demand = findDemand(id);
  const mine = projectsOfDemand(id).some(isOngoing);
  // Desligar vale sempre, para o aviso de uma demanda que liberou não ficar preso.
  if (!demand.watching && (isOnMenu(demand) || mine)) throw new RuleError('O aviso vale só para demandas fora do cardápio.');
  demand.watching = !demand.watching;
  return forTeacher(demand);
};

const QUESTION_LIMIT = 500;

/**
 * Pergunta à organização antes de decidir. Ela responde no próprio portal
 * (`orgPortal.answerQuestion`); a pergunta fica na demanda para os próximos docentes.
 */
export const askQuestion = (id: string, text: string): Demand => {
  const demand = findDemand(id);
  const question = text.trim();
  if (!question) throw new RuleError('Escreva a pergunta.');
  if (question.length > QUESTION_LIMIT) throw new RuleError(`A pergunta passa de ${QUESTION_LIMIT} caracteres. Tente ser mais direto.`);
  if (!isOnMenu(demand)) throw new RuleError('Esta demanda não está no cardápio agora. Se a sua proposta foi aceita, fale com a organização pelo contato dela.');
  const today = db.calendar.today;
  demand.questions.push({
    id: `${id}-q${demand.questions.length + 1}`,
    teacherName: db.account.name,
    mine: true,
    askedAt: today,
    askedTime: nextTime(today, conversationOf(demand.questions).map((message) => message.stamp)),
    text: question,
    replies: [],
  });
  return forTeacher(demand);
};
