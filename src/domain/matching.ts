import type { CourseLevel, Demand, DemandSuggestion, Discipline, MatchStrength } from './types';

/**
 * A compatibilidade é contada, não estimada (regra 9 do docs/fluxos.md):
 * a disciplina combina com a demanda quando trabalha pelo menos metade das
 * competências que a demanda pede. Demanda ou turma sem competências não tem veredito:
 * não é "combina" nem "não combina", e não some das listas por causa disso.
 *
 * A demanda combina quando a contagem combina OU a sugestão automática para a
 * turma é forte ou boa. A fraca muda a etiqueta e a ordem, nunca tira a
 * demanda da lista. A altura do curso vale sempre.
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
  /** O mesmo veredito só pela contagem, para as telas que mostram o medidor. */
  countedFits: boolean;
  /** A sugestão automática, quando ela é sobre esta turma. */
  suggestion?: DemandSuggestion;
  /** Sem competências definidas nem sugestão: não há veredito. */
  noVerdict: boolean;
}

/** Entra na lista padrão da turma (cardápio e Match Maker): combina, ou ainda não há veredito. A altura do curso vale sempre. */
export const isListedFor = (match: DisciplineMatch) => !match.aboveLevel && (match.fits || match.noVerdict);

/** Não combinar não bloqueia (regra 9), mas pede confirmação. Sem veredito não há o que confirmar. */
export const needsConfirmation = (match: DisciplineMatch) => !match.fits && !match.noVerdict;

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
  const fits = countedFits || (!aboveLevel && suggestion !== undefined && suggestion.strength !== 'weak');
  return { discipline, covered, missing, aboveLevel, fits, countedFits, suggestion, noVerdict: (demand.skills.length === 0 || discipline.skills.length === 0) && !suggestion };
};

const STRENGTH_ORDER: Record<MatchStrength, number> = { strong: 2, good: 1, weak: 0 };

const suggestedOrder = ({ suggestion, fits }: DisciplineMatch) => (suggestion && fits ? STRENGTH_ORDER[suggestion.strength] : 0);

const isWeak = ({ suggestion }: DisciplineMatch) => suggestion?.strength === 'weak';

/** A turma da sugestão forte ou boa, as que combinam (a fraca por último) e, sem nenhuma, a da fraca ou a sem veredito. */
const classOrder = (match: DisciplineMatch) => {
  if (suggestedOrder(match) > 0) return 3;
  if (match.fits) return isWeak(match) ? 1 : 2;
  return (isWeak(match) || match.noVerdict) && !match.aboveLevel ? 0 : -1;
};

/**
 * A turma da sugestão forte ou boa primeiro. A fraca nunca passa à frente de outra que combina pela
 * contagem. Entre as demais, as que combinam vêm antes, da que mais cobre para a que menos cobre, e a que pode receber antes da que
 * está abaixo da altura pedida. Em empate, mantém a ordem das disciplinas.
 */
export const rankDisciplines = <D extends Discipline>(demand: Pick<Demand, 'skills' | 'level' | 'match'>, disciplines: D[]) =>
  disciplines
    .map((discipline) => matchDiscipline(demand, discipline))
    .sort(
      (a, b) =>
        classOrder(b) - classOrder(a) ||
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
 * nenhuma competência em comum nem sugestão não ajuda a decidir. Sem competências definidas, na demanda ou na turma, ela entra sem veredito. Em empate, mantém a ordem do cardápio.
 */
export const rankDemandsFor = (demands: Demand[], discipline: Discipline): DemandMatch[] =>
  demands
    .filter((demand) => demand.status === 'open')
    .map((demand) => ({ demand, match: matchDiscipline(demand, discipline) }))
    .filter(({ match }) => !match.aboveLevel && (match.covered.length > 0 || match.noVerdict || match.suggestion))
    .sort(
      (a, b) =>
        suggestedOrder(b.match) - suggestedOrder(a.match) ||
        Number(b.match.fits) - Number(a.match.fits) ||
        Number(isWeak(a.match)) - Number(isWeak(b.match)) ||
        b.match.covered.length - a.match.covered.length,
    );

/**
 * A indicação que a tela mostra. A do L.E.I. vale como veio. A automática só
 * enquanto a sugestão daquela turma for forte ou boa (o limiar é da API) e a turma
 * existir, no nível pedido.
 */
export const activeInvitation = (
  { invitation, match, level }: Pick<Demand, 'invitation' | 'match' | 'level'>,
  currentDisciplines: Pick<Discipline, 'id' | 'level'>[],
) => {
  if (!invitation?.automatic) return invitation;
  const discipline = match && match.strength !== 'weak' ? currentDisciplines.find(({ id }) => String(id) === String(match.disciplineId)) : undefined;
  return discipline && !isAboveLevel({ level }, discipline) ? invitation : undefined;
};
