import type { CourseLevel, Demand, DemandSuggestion, Discipline, MatchStrength } from './types';

/**
 * A compatibilidade é contada, não estimada (regra 9 do docs/fluxos.md):
 * a disciplina combina com a demanda quando trabalha pelo menos metade das
 * competências que a demanda pede. Demanda sem competências não tem veredito:
 * não é "combina" nem "não combina", e não some das listas por causa disso.
 *
 * Quando a API manda a sugestão automática para a turma, ela vale no lugar da
 * contagem, que fica de reserva. A altura do curso vale nos dois casos.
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
  /** O mesmo veredito só pela contagem, sem a sugestão automática. */
  countedFits: boolean;
  /** A sugestão automática, quando ela é sobre esta turma. */
  suggestion?: DemandSuggestion;
  /** Sem competências definidas nem sugestão: não há veredito. */
  noVerdict: boolean;
}

/** Entra na lista padrão da turma (cardápio e Match Maker): combina, ou ainda não há veredito. A altura do curso vale sempre. */
export const isListedFor = (match: DisciplineMatch) => !match.aboveLevel && (match.fits || match.noVerdict);

/**
 * Cobertura baixa não bloqueia (regra 9), mas pede confirmação, a não ser que a sugestão automática
 * diga que combina. Demanda sem competências não tem o que confirmar.
 */
export const needsConfirmation = (match: DisciplineMatch) => !match.fits && !match.countedFits && match.covered.length + match.missing.length > 0;

const normalize = (skill: string) => skill.trim().toLocaleLowerCase('pt-BR');

export const matchDiscipline = <D extends Discipline>(demand: Pick<Demand, 'skills' | 'level' | 'match'>, discipline: D): DisciplineMatch<D> => {
  const taught = new Set(discipline.skills.map(normalize));
  const covered = demand.skills.filter((skill) => taught.has(normalize(skill)));
  const missing = demand.skills.filter((skill) => !taught.has(normalize(skill)));
  const coversEnough = demand.skills.length > 0 && covered.length / demand.skills.length >= MIN_COVERAGE;
  const aboveLevel = isAboveLevel(demand, discipline);
  const countedFits = coversEnough && !aboveLevel;
  // A API manda o id como número e a disciplina pode vir como texto.
  const suggestion = demand.match && String(demand.match.disciplineId) === String(discipline.id) ? demand.match : undefined;
  const fits = suggestion ? suggestion.strength !== 'weak' && !aboveLevel : countedFits;
  return { discipline, covered, missing, aboveLevel, fits, countedFits, suggestion, noVerdict: demand.skills.length === 0 && !suggestion };
};

const STRENGTH_ORDER: Record<MatchStrength, number> = { strong: 2, good: 1, weak: 0 };

const suggestedOrder = ({ suggestion, fits }: DisciplineMatch) => (suggestion && fits ? STRENGTH_ORDER[suggestion.strength] : 0);

/**
 * A turma da sugestão forte ou boa primeiro. A fraca nunca passa à frente de outra que combina pela
 * contagem. Depois, as que combinam, da que mais cobre para a que menos cobre, e a que pode receber antes da que
 * está abaixo da altura pedida. Em empate, mantém a ordem das disciplinas.
 */
export const rankDisciplines = <D extends Discipline>(demand: Pick<Demand, 'skills' | 'level' | 'match'>, disciplines: D[]) =>
  disciplines
    .map((discipline) => matchDiscipline(demand, discipline))
    .sort(
      (a, b) =>
        Number(Boolean(b.suggestion && b.fits)) - Number(Boolean(a.suggestion && a.fits)) ||
        Number(b.fits) - Number(a.fits) ||
        // Entre as que não combinam, a sugerida vem antes, para o veredito dela aparecer.
        Number(Boolean(b.suggestion && !b.aboveLevel)) - Number(Boolean(a.suggestion && !a.aboveLevel)) ||
        b.covered.length - a.covered.length ||
        Number(a.aboveLevel) - Number(b.aboveLevel),
    );

export interface DemandMatch {
  demand: Demand;
  match: DisciplineMatch;
}

/**
 * O que o Match Maker sugere para uma turma: demandas livres, primeiro as da
 * sugestão automática e depois das que mais combinam para as que menos. Demanda acima da altura do curso nunca entra (RN-03) e demanda sem
 * nenhuma competência em comum nem sugestão não ajuda a decidir. Sem competências definidas ela entra, sem veredito. Em empate, mantém a ordem do cardápio.
 */
export const rankDemandsFor = (demands: Demand[], discipline: Discipline): DemandMatch[] =>
  demands
    .filter((demand) => demand.status === 'open')
    .map((demand) => ({ demand, match: matchDiscipline(demand, discipline) }))
    .filter(({ match }) => !match.aboveLevel && (match.covered.length > 0 || match.noVerdict || match.suggestion))
    .sort((a, b) => suggestedOrder(b.match) - suggestedOrder(a.match) || Number(b.match.fits) - Number(a.match.fits) || b.match.covered.length - a.match.covered.length);
