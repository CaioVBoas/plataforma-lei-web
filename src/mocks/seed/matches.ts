import type { DemandSuggestion } from '@/domain/types';

/**
 * As sugestões automáticas que a API calcularia, por demanda. As que ficam de
 * fora mostram a regra de reserva, pela contagem de competências.
 */
export const MATCHES: Record<string, DemandSuggestion> = {
  'mesa-rotas': { disciplineId: 'ds', strength: 'strong', reason: 'A ementa trata de aplicações web com banco de dados, que é o que as rotas de coleta pedem.' },
  nase: { disciplineId: 'ds', strength: 'good', reason: 'Banco de dados e visualização de dados da disciplina cobrem a fila por tempo de espera.' },
  hc: { disciplineId: 'es1', strength: 'good', reason: 'Modelagem de processos ajuda a turma a desenhar a regra de distribuição das consultas.' },
  'grio-hortas': { disciplineId: 'ds', strength: 'weak', reason: 'Só a visualização de dados aparece na ementa; o mapa pede georreferenciamento.' },
  recife: { disciplineId: 'ds', strength: 'weak', reason: 'A demanda pede desenvolvimento móvel e sincronização offline, que a disciplina não trabalha.' },
};
