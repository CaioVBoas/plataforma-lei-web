import type { CourseLevel, Demand, Discipline } from './types';

/**
 * A compatibilidade é contada, não estimada (regra 9 do docs/fluxos.md):
 * a disciplina combina com a demanda quando trabalha pelo menos metade das
 * competências que a demanda pede. Demanda sem competências não tem veredito:
 * não é "combina" nem "não combina", e não some das listas por causa disso.
 */
const MIN_COVERAGE = 0.5;

const LEVEL_ORDER: Record<CourseLevel, number> = { intro: 0, intermediate: 1, advanced: 2 };

/** RN-03: a demanda não pode pedir mais do que a altura do curso em que a turma está. */
export const isAboveLevel = (demand: Pick<Demand, 'level'>, discipline: Pick<Discipline, 'level'>) =>
  LEVEL_ORDER[demand.level] > LEVEL_ORDER[discipline.level];

export interface DisciplineMatch<D extends Discipline = Discipline> {
  discipline: D;
  covered: string[];
  missing: string[];
  /** A turma cobre as competências, mas a demanda pede mais do que a altura do curso. */
  aboveLevel: boolean;
  fits: boolean;
  /** A demanda não tem competências definidas: não há o que comparar. */
  noVerdict: boolean;
}

/** Entra na lista padrão da turma (cardápio e Match Maker): combina, ou ainda não há veredito. A altura do curso vale sempre. */
export const isListedFor = (match: DisciplineMatch) => !match.aboveLevel && (match.fits || match.noVerdict);

/** Cobertura baixa não bloqueia (regra 9), mas pede confirmação. Sem veredito, não há o que confirmar. */
export const needsConfirmation = (match: DisciplineMatch) => !match.fits && !match.noVerdict;

const normalize = (skill: string) => skill.trim().toLocaleLowerCase('pt-BR');

export const matchDiscipline = <D extends Discipline>(demand: Pick<Demand, 'skills' | 'level'>, discipline: D): DisciplineMatch<D> => {
  const taught = new Set(discipline.skills.map(normalize));
  const covered = demand.skills.filter((skill) => taught.has(normalize(skill)));
  const missing = demand.skills.filter((skill) => !taught.has(normalize(skill)));
  const coversEnough = demand.skills.length > 0 && covered.length / demand.skills.length >= MIN_COVERAGE;
  const aboveLevel = isAboveLevel(demand, discipline);
  return { discipline, covered, missing, aboveLevel, fits: coversEnough && !aboveLevel, noVerdict: demand.skills.length === 0 };
};

/**
 * As que combinam primeiro, depois da que mais cobre para a que menos cobre, e a que pode receber antes da que
 * está abaixo da altura pedida. Em empate, mantém a ordem das disciplinas.
 */
export const rankDisciplines = <D extends Discipline>(demand: Pick<Demand, 'skills' | 'level'>, disciplines: D[]) =>
  disciplines
    .map((discipline) => matchDiscipline(demand, discipline))
    .sort((a, b) => Number(b.fits) - Number(a.fits) || b.covered.length - a.covered.length || Number(a.aboveLevel) - Number(b.aboveLevel));

export interface DemandMatch {
  demand: Demand;
  match: DisciplineMatch;
}

/**
 * O que o Match Maker sugere para uma turma: demandas livres, das que mais
 * combinam para as que menos. Demanda acima da altura do curso nunca entra (RN-03) e demanda sem
 * nenhuma competência em comum não ajuda a decidir. Sem competências definidas ela entra, sem veredito. Em empate, mantém a ordem do cardápio.
 */
export const rankDemandsFor = (demands: Demand[], discipline: Discipline): DemandMatch[] =>
  demands
    .filter((demand) => demand.status === 'open')
    .map((demand) => ({ demand, match: matchDiscipline(demand, discipline) }))
    .filter(({ match }) => !match.aboveLevel && (match.covered.length > 0 || match.noVerdict))
    .sort((a, b) => Number(b.match.fits) - Number(a.match.fits) || b.match.covered.length - a.match.covered.length);
