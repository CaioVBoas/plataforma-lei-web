import { formatShortDate } from '@/domain/calendar';
import { isTriageQuestion } from '@/domain/submission';
import { paths } from '@/routes/paths';
import type { OrgDemandSummary } from '../types';

export interface DemandGuidance {
  /** O que está acontecendo, em uma frase simples. */
  now: string;
  /** Se a vez é da organização: o botão fica em vermelho cheio e o cartão ganha o aviso "Sua vez". */
  yourTurn: boolean;
  /** O ícone do botão diz a ação sem precisar ler: escrever, responder, ver, acompanhar. */
  action: { label: string; to: string; icon: 'write' | 'answer' | 'see' | 'follow' | 'done' };
}

/**
 * Para quem não está acostumado com sistemas: cada demanda diz o que está
 * acontecendo, se precisa de alguma coisa de vocês e qual botão apertar.
 */
export const demandGuidance = (demand: OrgDemandSummary): DemandGuidance => {
  // Com um projeto só, o botão vai direto a ele; com vários, à tela que os lista.
  const onlyProject = demand.projectIds.length === 1 ? demand.projectIds[0] : undefined;
  const several = demand.projectIds.length > 1;
  const detail = demand.archived ? (onlyProject ? paths.orgProject(onlyProject) : paths.orgProjects) : paths.orgDemand(demand.id);
  const toProjects = onlyProject ? paths.orgProject(onlyProject) : detail;
  const questions = demand.unanswered;

  // Turma esperando resposta vem antes de qualquer outra coisa: com vários pedidos ou um, a tela é a da demanda.
  const proposals = demand.proposals.length;
  if (proposals > 0) {
    return {
      now: `${proposals === 1 ? 'Uma turma quer' : `${proposals} turmas querem`} trabalhar nesta demanda e espera${proposals === 1 ? '' : 'm'} a resposta de vocês.`,
      yourTurn: true,
      action: { label: proposals === 1 ? 'Ver a turma e responder' : 'Ver as turmas e responder', to: paths.orgDemand(demand.id), icon: 'answer' },
    };
  }

  switch (demand.stage) {
    case 'draft':
      return {
        now: 'Só vocês veem este rascunho. Terminem de escrever e enviem.',
        yourTurn: true,
        action: { label: 'Continuar escrevendo', to: paths.orgEditDemand(demand.id), icon: 'write' },
      };
    case 'needs-changes':
      return isTriageQuestion(demand.review)
        ? {
            now: `Falta uma informação para publicar. ${demand.review?.note}`,
            yourTurn: true,
            action: { label: 'Responder a pergunta', to: detail, icon: 'answer' },
          }
        : {
            now: 'A demanda não pôde ser publicada. Vejam o motivo e, se quiserem, reescrevam.',
            yourTurn: true,
            action: { label: 'Ver o motivo', to: detail, icon: 'see' },
          };
    case 'in-review':
      return {
        now: `Em análise desde ${formatShortDate(demand.date)}. Vocês não precisam fazer nada agora.`,
        yourTurn: false,
        action: { label: 'Ver a demanda', to: detail, icon: 'see' },
      };
    case 'open': {
      if (demand.onMenu === false) {
        return {
          now: 'Fora do cardápio: vocês estão no limite de turmas. Ela volta quando um projeto terminar ou uma turma desistir.',
          yourTurn: false,
          action: { label: 'Ver a demanda', to: detail, icon: 'see' },
        };
      }
      const waiting = 'Os docentes do CIn já podem ver e propor.';
      if (questions > 0) {
        return {
          now: `${waiting} ${questions === 1 ? 'Uma pergunta espera' : `${questions} perguntas esperam`} resposta de vocês.`,
          yourTurn: true,
          action: { label: questions === 1 ? 'Responder a pergunta' : `Responder ${questions} perguntas`, to: paths.orgDemand(demand.id, 'perguntas'), icon: 'answer' },
        };
      }
      return { now: `${waiting} Vocês não precisam fazer nada agora.`, yourTurn: false, action: { label: 'Ver a demanda', to: detail, icon: 'see' } };
    }
    case 'in-project':
      return {
        now: 'Uma turma está com vocês nesta demanda. Acompanhem as etapas.',
        yourTurn: false,
        action: { label: several ? 'Ver as turmas' : 'Acompanhar a turma', to: toProjects, icon: 'follow' },
      };
    default:
      return {
        now: 'Projeto concluído. O resultado ficou registrado no perfil de vocês.',
        yourTurn: false,
        action: { label: several ? 'Ver os resultados' : 'Ver o resultado', to: toProjects, icon: 'done' },
      };
  }
};
