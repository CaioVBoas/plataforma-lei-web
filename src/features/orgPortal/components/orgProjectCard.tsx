import { Link } from 'react-router-dom';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { CheckIcon, FolderIcon } from '@/components/ui/icons';
import { Tag } from '@/components/ui/tag';
import { formatRelativeDays, formatShortDate } from '@/domain/calendar';
import { canConfirmDelivery, isOverdue, nextStep, projectStage } from '@/domain/projectLifecycle';
import type { IsoDate } from '@/domain/types';
import { MilestoneTrack } from '@/features/projects/shared/components/milestoneTrack';
import { STAGE_COPY } from '@/features/projects/shared/utils/projectPresentation';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import type { OrgProjectSummary } from '../types';
import { ORG_FACING_MILESTONES, ORG_MILESTONE_COPY, ORG_PAUSED_COPY } from '../utils/orgPresentation';

/** Um projeto em cartão: estado, quem faz, o andamento em seis traços e o próximo passo em palavras simples. */
export const OrgProjectCard = ({ project, today }: { project: OrgProjectSummary; today: IsoDate }) => {
  const stage = STAGE_COPY[projectStage(project)];
  const paused = projectStage(project) === 'paused';
  const next = nextStep(project);
  const overdue = next ? isOverdue(next, today) : false;
  const toConfirm = canConfirmDelivery(project);
  const withYou = next ? ORG_FACING_MILESTONES.includes(next.id) : false;

  return (
    <article className="flex h-full min-w-0 flex-col rounded-lg border border-line bg-surface p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tag pill tone={stage.tone}>
          {stage.label}
        </Tag>
        {withYou && <span className="text-small font-semibold text-accent">Com a participação de vocês</span>}
      </div>
      <h3 className="mt-4 text-h4 font-semibold text-ink">{project.title}</h3>
      <p className="mt-1.5 text-small text-ink-2">
        {project.disciplineName}, com {project.teacherName} · {project.semester}
      </p>
      <MilestoneTrack milestones={project.milestones} className="mt-5" />

      <div className="mt-auto pt-6">
        <p className="rounded-md bg-canvas px-4 py-3.5 text-small text-ink">
          {paused ? (
            ORG_PAUSED_COPY
          ) : (
            <>
              <span className="font-semibold">{next ? 'Próximo passo: ' : 'Resultado: '}</span>
              {next ? (
                <>
                  {ORG_MILESTONE_COPY[next.id].title},{' '}
                  <span className={cn(overdue && 'font-semibold text-caution')}>
                    {overdue ? 'atrasado, era para ' : 'até '}
                    {formatShortDate(next.dueAt)} ({formatRelativeDays(today, next.dueAt)})
                  </span>
                  .
                </>
              ) : (
                (project.outcome?.summary ?? (projectStage(project) === 'done' ? 'Projeto concluído.' : 'Nenhuma etapa a cumprir.'))
              )}
            </>
          )}
        </p>
        <Link
          to={paths.orgProject(project.id)}
          className={cn(buttonClassName({ variant: toConfirm ? 'primary' : 'secondary', size: 'xl', fullWidth: true }), 'mt-4')}
        >
          {toConfirm ? <CheckIcon size={20} /> : <FolderIcon size={20} />}
          {toConfirm ? 'Confirmar a entrega' : 'Abrir'}
        </Link>
      </div>
    </article>
  );
};
