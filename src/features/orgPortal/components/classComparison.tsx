import { Link } from 'react-router-dom';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { FolderIcon } from '@/components/ui/icons';
import { Tag } from '@/components/ui/tag';
import { formatRelativeDays, formatShortDate } from '@/domain/calendar';
import { isOverdue, nextStep, projectStage } from '@/domain/projectLifecycle';
import type { IsoDate } from '@/domain/types';
import { useProjectPanel } from '@/features/projects/shared/hooks/useProjectPanel';
import { ADOPTION_COPY, STAGE_COPY } from '@/features/projects/shared/utils/projectPresentation';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { pluralize } from '@/utils/format';
import type { OrgProjectSummary } from '../types';
import { ORG_MILESTONE_COPY } from '../utils/orgPresentation';

/**
 * As mesmas linhas na mesma ordem em todo cartão. Cada cartão ocupa sete linhas
 * da grade da lista (cabeçalho, cinco dados e botão), e é isso que as alinha
 * entre as turmas vizinhas.
 */
const ClassCard = ({ project, today }: { project: OrgProjectSummary; today: IsoDate }) => {
  const stage = STAGE_COPY[projectStage(project)];
  const next = nextStep(project);
  const paused = projectStage(project) === 'paused';
  const panel = useProjectPanel('organization', project.id);
  const deliverables = panel.data ? panel.data.deliverables || 'Ainda não combinada' : panel.isPending ? 'Carregando' : 'Não deu para carregar';

  const rows = [
    { label: 'Etapa atual', value: next ? ORG_MILESTONE_COPY[next.id].title : paused ? 'Pausado' : 'Todas feitas' },
    {
      label: 'Próximo prazo',
      value: next ? (
        <span className={cn(isOverdue(next, today) && 'font-semibold text-caution')}>
          {isOverdue(next, today) && 'Atrasado: '}
          {formatShortDate(next.dueAt)} ({formatRelativeDays(today, next.dueAt)})
        </span>
      ) : (
        'Nenhum'
      ),
    },
    { label: 'Equipes', value: pluralize(project.teams, 'equipe', 'equipes') },
    { label: 'Entrega combinada', value: deliverables },
    {
      label: 'Resultado',
      value: project.outcome
        ? `${project.outcome.summary} ${ADOPTION_COPY[project.outcome.adoption]}.${project.deliveryConfirmedAt ? ' Entrega confirmada por vocês.' : ''}`
        : paused
          ? 'Sem resultado: projeto pausado'
          : 'Sai no fim do semestre',
    },
  ];

  return (
    <article className="row-span-7 grid min-w-0 grid-rows-subgrid rounded-lg border border-line bg-surface p-6">
      <header className="pb-4">
        <Tag pill tone={stage.tone}>
          {stage.label}
        </Tag>
        <h3 className="mt-3 text-h4 font-semibold text-ink">{project.disciplineName}</h3>
        <p className="mt-0.5 text-small text-ink-2">
          {project.teacherName} · {project.semester}
        </p>
      </header>
      <dl className="row-span-5 grid grid-rows-subgrid">
        {rows.map(({ label, value }) => (
          <div key={label} className="min-w-0 border-t border-line py-3">
            <dt className="text-caption text-ink-3">{label}</dt>
            <dd className="mt-0.5 text-small break-words whitespace-pre-line text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <Link to={paths.orgProject(project.id)} className={cn(buttonClassName({ variant: 'secondary', size: 'xl', fullWidth: true }), 'mt-2 self-end')}>
        <FolderIcon size={20} />
        Abrir
      </Link>
    </article>
  );
};

/** As turmas aceitas de uma demanda lado a lado; em tela estreita, uma embaixo da outra. */
export const ClassComparison = ({ projects, today }: { projects: OrgProjectSummary[]; today: IsoDate }) => (
  <section aria-labelledby="class-comparison" className="mb-10">
    <h2 id="class-comparison" className="mb-1 text-h3 text-ink">
      As turmas desta demanda
    </h2>
    <p className="mb-4 text-small text-ink-2">Comparem o andamento e o que cada uma combinou de entregar.</p>
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-x-5">
      {projects.map((project) => (
        <li key={project.id} className="row-span-7 mb-5 grid grid-rows-subgrid">
          <ClassCard project={project} today={today} />
        </li>
      ))}
    </ul>
  </section>
);
