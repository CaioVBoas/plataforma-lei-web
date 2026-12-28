import { isOngoing } from './projectLifecycle';
import type { Project } from './types';

/** Com quantas turmas a organização trabalha ao mesmo tempo. Ela responde uma vez só. */
export const CLASS_LIMIT = { min: 1, max: 50 } as const;

export const CLASS_LIMIT_MISSING = 'Informe com quantas turmas a organização quer trabalhar ao mesmo tempo.';

/** O que corrigir no limite digitado; sem retorno quando ele serve. */
export const classLimitProblem = (value: string | number) => {
  const text = String(value).trim();
  if (!text) return CLASS_LIMIT_MISSING;
  const limit = Number(text);
  if (/^\d+$/.test(text) && limit >= CLASS_LIMIT.min && limit <= CLASS_LIMIT.max) return undefined;
  return `Escreva um número inteiro de ${CLASS_LIMIT.min} a ${CLASS_LIMIT.max}. Ex.: 2.`;
};

type CountedProject = Pick<Project, 'demandId' | 'stage' | 'milestones'>;

/**
 * Quem ocupa lugar: turma aceita e não encerrada. Recebe os projetos de uma
 * organização. Sem limite definido, cabe uma turma por demanda.
 */
export const hasSlot = (limit: number | null, projects: CountedProject[], demandId: string) =>
  limit === null ? !projects.some((project) => project.demandId === demandId && isOngoing(project)) : projects.filter(isOngoing).length < limit;

/** Lugares livres; sem retorno quando a organização não definiu o limite. */
export const slotsLeft = (limit: number | null, projects: CountedProject[]) =>
  limit === null ? undefined : Math.max(0, limit - projects.filter(isOngoing).length);

/** O que a organização precisa saber antes de aceitar. Com lugar de sobra, nada. */
export const slotAdvice = (free: number | undefined, waiting: number): 'none' | 'last' | 'short' | undefined => {
  if (free === undefined) return undefined;
  if (free === 0) return 'none';
  if (free === 1) return 'last';
  return waiting > free ? 'short' : undefined;
};
