import { Button } from '@/components/ui/button';
import { CheckIcon, CopyIcon } from '@/components/ui/icons';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { formatShortDate } from '@/domain/calendar';
import { isOverdue, nextMilestone, projectStage } from '@/domain/projectLifecycle';
import type { IsoDate, Milestone, Project } from '@/domain/types';
import { cn } from '@/utils/cn';
import { ADOPTION_COPY, MILESTONE_COPY, milestoneDateLine } from '../../shared/utils/projectPresentation';

interface NextStepCardProps {
  project: Project;
  today: IsoDate;
  onAct: (milestone: Milestone) => void;
}

/**
 * Projeto encerrado: a plataforma não emite certificado. O que falta é o
 * relatório final no SIGAA (RN-06), e o texto do resultado já serve de base.
 */
const FinalReportCard = ({ project }: { project: Project }) => {
  const { copiedKey, copy } = useCopyToClipboard();
  const summary = project.outcome?.summary;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-lg border border-line bg-canvas p-5 sm:p-6">
      <div className="min-w-0 flex-[1_1_380px]">
        <p className="text-small font-medium text-ink-3">Resultado</p>
        <p className="mt-1.5 text-h4">{summary ?? 'Projeto concluído.'}</p>
        {project.outcome && <p className="mt-1 text-small text-ink-2">{ADOPTION_COPY[project.outcome.adoption]}.</p>}
        {project.deliveryConfirmedAt && (
          <div className="mt-3 border-l-2 border-accent pl-4">
            <p className="text-small font-semibold text-ink">A organização confirmou a entrega em {formatShortDate(project.deliveryConfirmedAt)}.</p>
            {project.deliveryComment && <p className="mt-1 text-small break-words whitespace-pre-line text-ink-2">{project.deliveryComment}</p>}
          </div>
        )}
        <p className="mt-3 text-small text-ink-2">
          Envie o relatório final no SIGAA com este resultado. É a aprovação dele pela PROExC que libera o certificado de horas dos estudantes.
        </p>
      </div>
      {summary && (
        <Button onClick={() => copy('summary', summary)}>
          <CopyIcon size={16} />
          {copiedKey === 'summary' ? 'Copiado' : 'Copiar resultado'}
        </Button>
      )}
    </div>
  );
};

/** Topo do projeto: responde "o que eu faço agora" com uma única ação. */
export const NextStepCard = ({ project, today, onAct }: NextStepCardProps) => {
  // Pausado não tem próximo passo nem relatório a enviar: a turma saiu da demanda.
  if (projectStage(project) === 'paused') return null;
  const milestone = nextMilestone(project.milestones);

  if (!milestone) return <FinalReportCard project={project} />;

  const copy = MILESTONE_COPY[milestone.id];
  const overdue = isOverdue(milestone, today);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-lg border border-line bg-canvas p-5 sm:p-6">
      <div className="min-w-0 flex-[1_1_380px]">
        <p className={cn('text-small font-medium', overdue ? 'text-caution' : 'text-ink-3')}>
          Próximo passo · {milestoneDateLine(milestone, today, true)}
        </p>
        <p className="mt-1.5 text-h4">{copy.title}</p>
        <p className="mt-1 text-small text-ink-2">{copy.description}</p>
      </div>
      <Button variant="primary" size="lg" onClick={() => onAct(milestone)} className="max-w-full text-center whitespace-normal!">
        <CheckIcon size={16} />
        {copy.action}
      </Button>
    </div>
  );
};
