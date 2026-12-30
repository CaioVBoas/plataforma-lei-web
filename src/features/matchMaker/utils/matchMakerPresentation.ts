import { isListedFor, type DemandMatch } from '@/domain/matching';
import type { MatchMakerView } from '@/routes/paths';
import { normalizeText } from '@/utils/format';

export const MATCH_MAKER_VIEWS = ['combinam', 'parte'] as const satisfies readonly MatchMakerView[];

const COUNTED_HELP: Record<MatchMakerView, string> = {
  combinam: 'A turma cobre pelo menos metade das competências e a demanda cabe na altura do curso. As sem competências definidas também aparecem aqui.',
  parte: 'A turma cobre menos da metade. Dá para propor, mas a janela pede que você confirme.',
};

const SUGGESTED_HELP: Record<MatchMakerView, string> = {
  combinam: 'Primeiro as que a sugestão automática aponta. Depois, as demandas em que a turma cobre pelo menos metade das competências, na altura do curso.',
  parte: 'A turma cobre menos da metade. Dá para propor, mas a janela pede que você confirme.',
};

export const viewHelp = (view: MatchMakerView, suggestions: DemandMatch[]) => (suggestions.some(({ match }) => match.suggestion) ? SUGGESTED_HELP : COUNTED_HELP)[view];

export const itemsForView = (view: MatchMakerView, suggestions: DemandMatch[]) => suggestions.filter(({ match }) => isListedFor(match) === (view === 'combinam'));

/** Só competências que a turma trabalha e que alguma demanda da lista pede: todo chip leva a algum resultado. */
export const filterableSkills = (items: DemandMatch[]) => [...new Set(items.flatMap(({ match }) => match.covered))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/** Valor do filtro de competência que não filtra nada. */
export const ALL_SKILLS = 'todas';

/** Só as demandas cuja competência pedida a turma já cobre. */
export const filterBySkill = (items: DemandMatch[], skill: string) => (skill === ALL_SKILLS ? items : items.filter(({ match }) => match.covered.includes(skill)));

/** Busca pelo nome da demanda ou da organização, sem acento nem caixa. */
export const filterBySearch = (items: DemandMatch[], search: string) => {
  const term = normalizeText(search.trim());
  return term ? items.filter(({ demand }) => normalizeText(`${demand.title} ${demand.organization.name}`).includes(term)) : items;
};
