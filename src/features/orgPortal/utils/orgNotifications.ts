import { daysBetween, formatShortDate } from '@/domain/calendar';
import { nextStep, projectStage } from '@/domain/projectLifecycle';
import { isTriageQuestion } from '@/domain/submission';
import type { IsoDate } from '@/domain/types';
import type { PortalNotification } from '@/features/notifications/buildNotifications';
import { milestoneDateLine } from '@/features/projects/shared/utils/projectPresentation';
import { paths } from '@/routes/paths';
import { capitalize, pluralize } from '@/utils/format';
import type { OrgDemandSummary, OrgProjectSummary } from '../types';
import { ORG_FACING_MILESTONES, ORG_MILESTONE_COPY } from './orgPresentation';

/** Etapa com a organização entra nos avisos quando falta até isso. */
const MILESTONE_NOTICE_DAYS = 14;

/** Projeto pausado continua como novidade por duas semanas. */
const PAUSED_FRESH_DAYS = 14;

/**
 * Os avisos da organização saem do que ela já tem: turmas esperando resposta,
 * perguntas de docentes sem resposta e demandas devolvidas pela análise pedem
 * decisão; etapa chegando e projeto pausado são novidade.
 */
export const buildOrgNotifications = (demands: OrgDemandSummary[], projects: OrgProjectSummary[], today: IsoDate): PortalNotification[] => {
  const questions = demands
    .filter((demand) => demand.unanswered > 0)
    .map<PortalNotification>((demand) => ({
      id: `question-${demand.id}`,
      kind: 'question',
      actionable: true,
      tone: 'accent',
      label: pluralize(demand.unanswered, 'pergunta sem resposta', 'perguntas sem resposta'),
      title: demand.unanswered === 1 ? 'Um docente perguntou sobre sua demanda' : 'Docentes perguntaram sobre sua demanda',
      context: demand.title,
      to: paths.orgDemand(demand.id, 'perguntas'),
    }));

  const proposals = demands.flatMap((demand) =>
    demand.proposals.map<PortalNotification>((proposal) => ({
      id: `proposal-${proposal.id}`,
      kind: 'proposal',
      actionable: true,
      tone: 'accent',
      label: `Pedido em ${formatShortDate(proposal.createdAt)}`,
      title: 'Uma turma espera a resposta de vocês',
      context: `${demand.title} · ${proposal.disciplineName}`,
      to: paths.orgDemand(demand.id),
    })),
  );

  const reviews = demands
    .filter((demand) => demand.stage === 'needs-changes')
    .map<PortalNotification>((demand) => ({
      id: `review-${demand.id}`,
      kind: 'review',
      actionable: true,
      tone: 'caution',
      label: `Em ${formatShortDate(demand.review?.at ?? demand.date)}`,
      title: isTriageQuestion(demand.review) ? 'Falta uma informação na sua demanda' : 'Sua demanda não pôde ser publicada',
      context: demand.title,
      to: paths.orgDemand(demand.id),
    }));

  const milestones = projects.flatMap((project) => {
    const next = nextStep(project);
    if (!next || !ORG_FACING_MILESTONES.includes(next.id) || daysBetween(today, next.dueAt) > MILESTONE_NOTICE_DAYS) return [];
    return [
      {
        id: `project-${project.id}-${next.id}`,
        kind: 'project',
        actionable: false,
        tone: 'neutral',
        label: capitalize(milestoneDateLine(next, today, true)),
        title: ORG_MILESTONE_COPY[next.id].title,
        context: `${project.title} · ${project.disciplineName}`,
        to: paths.orgProject(project.id),
      } satisfies PortalNotification,
    ];
  });

  const paused = projects.flatMap((project) => {
    if (projectStage(project) !== 'paused' || !project.pausedAt || daysBetween(project.pausedAt, today) > PAUSED_FRESH_DAYS) return [];
    return [
      {
        id: `paused-${project.id}`,
        kind: 'project',
        actionable: false,
        tone: 'caution',
        label: `Em ${formatShortDate(project.pausedAt)}`,
        title: 'Um projeto foi pausado porque o docente saiu',
        context: `${project.title} · ${project.disciplineName}`,
        to: paths.orgProject(project.id),
      } satisfies PortalNotification,
    ];
  });

  return [...proposals, ...reviews, ...questions, ...paused, ...milestones];
};
