import { isOngoing } from '@/domain/projectLifecycle';
import type { Demand } from '@/domain/types';
import type { DemandDetail } from '@/features/demands/types';
import { db, findOrThrow, RuleError } from '../db';
import { forTeacher, projectsOfDemand } from './demandView';
import { conversationOf, nextTime } from '@/domain/questions';

const findDemand = (id: string) => findOrThrow(db.demands, id, 'Demanda não encontrada.');

/** Demanda com projeto em aberto fica fora do cardápio (regra 3). */
export const listMenu = (): Demand[] => db.demands.filter((demand) => demand.status !== 'in-project').map(forTeacher);

/** Quem chega por link a uma demanda de outra turma ainda a lê e pode pedir aviso. */
export const getDemand = (id: string): DemandDetail => {
  const demand = findDemand(id);
  const [project] = projectsOfDemand(id);

  const { contact: _contact, ...organization } = findOrThrow(db.organizations, demand.organization.id, 'Organização não encontrada.');
  return { demand: forTeacher(demand), organization, projectId: project?.id };
};

export const toggleWatch = (id: string): Demand => {
  const demand = findDemand(id);
  const mine = projectsOfDemand(id).some(isOngoing);
  // Desligar vale sempre, para o aviso de uma demanda que liberou não ficar preso.
  if (!demand.watching && (demand.status !== 'in-project' || mine)) throw new RuleError('O aviso vale só para demandas que estão em projeto de outra disciplina.');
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
  if (demand.status === 'in-project') throw new RuleError('Esta demanda já virou projeto. Fale com a organização pelo contato do projeto.');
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
