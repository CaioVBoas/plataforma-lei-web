import type { DemandMatch } from '@/domain/matching';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { projectsLabel } from '@/features/disciplines/utils/disciplinePresentation';
import type { MatchMakerView } from '@/routes/paths';
import { joinWithAnd, pluralize } from '@/utils/format';
import type { StageState } from '../components/mascotStage';

/** Quanto cada passo da busca fica na tela. A soma é o tempo total; "Ver agora" pula. */
export const SEARCH_STEP_MS = 650;
export const SEARCH_STEPS = 3;

export const OPENING_STAGE: StageState = {
  tone: 'working',
  pose: 'walk',
  variant: 'searching',
  title: 'Abrindo o cardápio',
  text: 'Buscando as turmas do semestre e as demandas livres.',
};

export const NO_DISCIPLINE_STAGE: StageState = {
  tone: 'identity',
  pose: 'think',
  variant: 'empty',
  title: 'Antes, uma turma',
  text: 'Cadastre as turmas que você leciona neste semestre para comparar com as demandas.',
};

export const chooseStage = (discipline: DisciplineWithUsage | undefined, fits: number): StageState =>
  discipline
    ? {
        tone: 'identity',
        pose: 'idle',
        // Na primeira tela o caranguejo chama: os anéis saem do botão de play.
        variant: 'calling',
        title: discipline.name,
        text: `${pluralize(fits, 'demanda combina', 'demandas combinam')} com o que a turma trabalha. ${projectsLabel(discipline)} nela. Escolha Ver sugestões para continuar.`,
      }
    : { tone: 'identity', pose: 'idle', variant: 'calling', title: 'Qual turma vai propor?', text: 'Escolha uma turma e o PLEI mostra as demandas que combinam com ela.' };

export interface SearchFacts {
  skills: number;
  menu: number;
  fits: number;
  partial: number;
  /** Quantas demandas vieram com sugestão automática para a turma. */
  suggested: number;
}

/** O que cada passo da busca conta. Todos os números vêm dos dados que a pessoa cadastrou. */
export const searchStage = (step: number, discipline: DisciplineWithUsage, facts: SearchFacts): StageState => {
  const titles = [`Lendo o que ${discipline.name} trabalha`, 'Comparando com o cardápio', 'Contando o que combina', 'Pronto'];
  const texts = [
    `${pluralize(facts.skills, 'competência registrada', 'competências registradas')} por você na turma.`,
    `${pluralize(facts.menu, 'demanda', 'demandas')} no cardápio, cada uma com as competências que pede.`,
    facts.suggested > 0
      ? 'Entram as que a sugestão automática aponta e as em que a turma cobre metade das competências, na altura do curso.'
      : 'A regra é a mesma do cardápio: pelo menos metade das competências, na altura do curso.',
    `${pluralize(facts.fits, 'combina', 'combinam')} e ${pluralize(facts.partial, 'combina em parte', 'combinam em parte')}.`,
  ];
  const index = Math.min(step, titles.length - 1);
  const done = step >= SEARCH_STEPS;
  // O caranguejo anda um terço da faixa a cada passo e chega ao fim junto com o "Pronto".
  return { tone: 'working', pose: done ? 'idle' : 'walk', variant: done ? 'found' : 'searching', progress: Math.min(step / SEARCH_STEPS, 1), title: titles[index], text: texts[index] };
};

const EMPTY_STAGE: Record<MatchMakerView, Pick<StageState, 'title' | 'text'>> = {
  combinam: { title: 'Nada combina por enquanto', text: 'Veja as que combinam em parte ou revise as competências da turma.' },
  parte: { title: 'Nada combina em parte', text: 'Tudo o que tem algo em comum com a turma já aparece em Combinam.' },
};

/** O palco acompanha a sugestão escolhida. */
export const resultsStage = (selected: DemandMatch | undefined, view: MatchMakerView, discipline: DisciplineWithUsage): StageState => {
  if (!selected) return { tone: 'identity', pose: 'idle', ...EMPTY_STAGE[view] };
  const { demand, match } = selected;
  const total = demand.skills.length;
  // O veredito e o motivo ficam no painel da demanda: o balão não os repete.
  if (match.suggestion) return { tone: 'action', pose: 'think', title: demand.title, text: 'O motivo da sugestão está no detalhe, junto do botão de propor.' };
  if (match.noVerdict) {
    const missing = total === 0 ? `${demand.title} ainda não diz quais competências pede.` : `${discipline.name} ainda não tem competências marcadas.`;
    return { tone: 'action', pose: 'think', title: 'Sem competências definidas', text: `${missing} Leia o problema para decidir se é da turma.` };
  }
  return {
    tone: 'action',
    pose: 'think',
    title: match.fits ? `Combina com ${discipline.name}` : `Combina em parte com ${discipline.name}`,
    text: match.fits
      ? `${demand.title} pede ${total} competências e a turma cobre ${match.covered.length}.`
      : `A turma cobre ${match.covered.length} de ${total}. Falta ${joinWithAnd(match.missing)}.`,
  };
};
