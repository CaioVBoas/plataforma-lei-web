import { daysBetween, formatShortDate } from '@/domain/calendar';
import { activeInvitation } from '@/domain/matching';
import type { Demand, Discipline, IsoDate } from '@/domain/types';
import type { StatusTone } from '@/components/ui/statusLabel';
import { needsAttention, type AgendaItem } from '@/features/projects/shared/utils/agenda';
import { MILESTONE_COPY, milestoneDateLine } from '@/features/projects/shared/utils/projectPresentation';
import { paths } from '@/routes/paths';
import { capitalize } from '@/utils/format';

/** Os quatro primeiros são do docente; os outros, da organização. */
export type NotificationKind = 'invitation' | 'milestone' | 'released' | 'answer' | 'proposal' | 'question' | 'review' | 'project';

export interface PortalNotification {
  id: string;
  kind: NotificationKind;
  /** Pede uma decisão de quem está no portal; o resto é novidade para ler. */
  actionable: boolean;
  tone: StatusTone;
  label: string;
  title: string;
  context: string;
  to: string;
}

/** Resposta da organização continua como novidade por duas semanas. */
const ANSWER_FRESH_DAYS = 14;

/**
 * Os avisos do portal saem do que o docente já tem na mão: indicações,
 * prazos das etapas, demandas que liberaram e respostas às perguntas dele.
 */
export const buildNotifications = (agenda: AgendaItem[], menu: Demand[], disciplines: Discipline[], today: IsoDate): PortalNotification[] => {
  const invitations = menu
    .flatMap((demand) => {
      const invitation = demand.status === 'open' ? activeInvitation(demand, disciplines) : undefined;
      return invitation ? [{ demand, invitation }] : [];
    })
    .map<PortalNotification>(({ demand, invitation }) => ({
      id: `invitation-${demand.id}`,
      kind: 'invitation',
      actionable: true,
      tone: 'accent',
      ...(invitation.automatic
        ? { label: 'Indicação automática', title: `Uma demanda ${demand.match?.strength === 'good' ? 'combina bem' : 'combina muito'} com uma turma sua` }
        : { label: 'Indicação do L.E.I.', title: `${invitation.from.split(',')[0]} indicou uma demanda para você` }),
      context: `${demand.title} · ${demand.organization.name}`,
      to: paths.demand(demand.id),
    }));

  const milestones = agenda.filter(needsAttention).map<PortalNotification>(({ project, milestone, overdue }) => ({
    id: `milestone-${project.id}-${milestone.id}`,
    kind: 'milestone',
    actionable: true,
    tone: overdue ? 'caution' : 'neutral',
    label: capitalize(milestoneDateLine(milestone, today, true)),
    title: MILESTONE_COPY[milestone.id].title,
    context: `${project.title} · ${project.organization.name}`,
    to: paths.project(project.id, milestone.id === 'plan' ? 'plano' : undefined),
  }));

  const released = menu
    .filter((demand) => demand.watching && demand.status === 'open')
    .map<PortalNotification>((demand) => ({
      id: `released-${demand.id}`,
      kind: 'released',
      actionable: true,
      tone: 'positive',
      label: 'Liberou',
      title: 'A demanda que você esperava está livre',
      context: `${demand.title} · ${demand.organization.name}`,
      to: paths.demand(demand.id),
    }));

  const answers = menu.flatMap((demand) =>
    demand.questions
      .filter((question) => {
        const reply = question.replies.at(-1);
        return question.mine && reply !== undefined && daysBetween(reply.at, today) <= ANSWER_FRESH_DAYS;
      })
      .map<PortalNotification>((question) => ({
        id: `answer-${question.id}`,
        kind: 'answer',
        actionable: false,
        tone: 'neutral',
        label: `Respondida em ${formatShortDate(question.replies.at(-1)?.at ?? today)}`,
        title: `${demand.organization.name} respondeu sua pergunta`,
        context: demand.title,
        to: paths.demand(demand.id, 'perguntas'),
      })),
  );

  return [...invitations, ...released, ...milestones, ...answers];
};
