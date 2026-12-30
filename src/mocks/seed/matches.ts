import type { DemandSuggestion } from '@/domain/types';

/**
 * As sugestões automáticas que a API calcularia, por demanda. As que ficam de
 * fora mostram a regra de reserva, pela contagem de competências.
 */
export const MATCHES: Record<string, DemandSuggestion> = {
  'mesa-rotas': { disciplineId: 'ds', strength: 'strong', reason: 'A turma trabalha desenvolvimento web e banco de dados, que é o que as rotas de coleta pedem.' },
  nase: { disciplineId: 'ds', strength: 'good', reason: 'Banco de dados e visualização de dados da turma cobrem a fila por tempo de espera.' },
  hc: { disciplineId: 'es1', strength: 'good', reason: 'Modelagem de processos ajuda a turma a desenhar a regra de distribuição das consultas.' },
  'grio-hortas': { disciplineId: 'ds', strength: 'weak', reason: 'A turma só trabalha a visualização de dados; o mapa pede georreferenciamento.' },
  recife: { disciplineId: 'ds', strength: 'weak', reason: 'A demanda pede desenvolvimento móvel e sincronização offline, que a disciplina não trabalha.' },
};
