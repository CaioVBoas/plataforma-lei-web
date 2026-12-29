import { CLASS_LABELS } from '@/content/glossary';
import type { MouseEvent } from 'react';
import { FolderIcon, TrayIcon } from '@/components/ui/icons';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '@/components/feedback/queryStates';
import { useToast } from '@/components/feedback/toastContext';
import { ActionMenu } from '@/components/ui/actionMenu';
import { buttonClassName, textLinkClassName } from '@/components/ui/buttonStyles';
import { EmptyState } from '@/components/ui/emptyState';
import { FilterBar } from '@/components/ui/filterBar';
import { FilterDropdown } from '@/components/ui/filterDropdown';
import { Page } from '@/components/ui/page';
import { StatTiles } from '@/components/ui/profileHeader';
import { formatRelativeDays, formatShortDate } from '@/domain/calendar';
import type { ProjectStage } from '@/domain/projectLifecycle';
import type { IsoDate, Project } from '@/domain/types';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { pluralize } from '@/utils/format';
import { MILESTONE_COPY, proposalLine, STAGE_COPY } from '../shared/utils/projectPresentation';
import { useProjectsList, type ProjectListItem } from './useProjectsList';

type Filter = 'todos' | 'propostas' | 'planejamento' | 'andamento' | 'concluidos' | 'encerradas' | 'atrasados';

const STAGES_BY_FILTER: Partial<Record<Filter, ProjectStage[]>> = {
  propostas: ['sent'],
  planejamento: ['planning'],
  andamento: ['running'],
  concluidos: ['done'],
  encerradas: ['refused', 'withdrawn'],
};

const FILTERS: Filter[] = ['todos', 'propostas', 'planejamento', 'andamento', 'concluidos', 'encerradas', 'atrasados'];

const matchesFilter = (item: ProjectListItem, filter: Filter) => {
  if (filter === 'todos') return true;
  if (filter === 'atrasados') return item.overdue;
  return STAGES_BY_FILTER[filter]?.includes(item.stage) ?? false;
};

/** O plano inteiro, seção por seção, no formato em que é colado no SIGAA. */
const planText = (project: Project) => project.plan.map((section) => `${section.title}\n\n${section.text}`).join('\n\n');

/** A próxima etapa em poucas palavras: "em 7 dias", "atrasada há 3 dias". */
const nextStep = ({ next, overdue }: ProjectListItem, today: IsoDate) =>
  next && { title: MILESTONE_COPY[next.id].title, when: `${overdue ? 'atrasada ' : ''}${formatRelativeDays(today, next.dueAt)}` };

const HEADER_CELL = 'px-3 pb-2.5 text-overline text-ink-2';

const ProjectTableRow = ({ item, today }: { item: ProjectListItem; today: IsoDate }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const { copy } = useCopyToClipboard();
  const { project } = item;
  const step = nextStep(item, today);

  // A linha inteira abre o projeto; links e botões dentro dela cuidam do próprio clique.
  const openFromRow = (event: MouseEvent<HTMLTableRowElement>) => {
    if ((event.target as HTMLElement).closest('a, button')) return;
    navigate(paths.project(project.id));
  };

  const copyPlan = () => copy('plan', planText(project)).then(() => toast.show('Plano copiado. Cole seção por seção no SIGAA.'));

  return (
    <tr onClick={openFromRow} className="h-16 cursor-pointer transition-colors duration-150 hover:bg-canvas">
      <td className="px-3 py-3">
        <p className="line-clamp-2 text-small font-medium text-ink">{project.title}</p>
        <p className="mt-0.5 truncate text-caption text-ink-3">{project.organization.name}</p>
      </td>
      <td className="px-3 py-3">
        <p className="line-clamp-2 text-small text-ink">{project.disciplineName}</p>
      </td>
      <td className="px-3 py-3">
        {step ? (
          <>
            <p className="text-small font-medium text-ink">{step.title}</p>
            <p className={cn('mt-0.5 text-caption', item.overdue ? 'text-caution' : 'text-ink-3')}>{step.when}</p>
          </>
        ) : (
          <>
            <p className="text-small font-medium text-ink">{STAGE_COPY[item.stage].label}</p>
            <p className="mt-0.5 text-caption text-ink-3">{proposalLine(project)}</p>
          </>
        )}
      </td>
      <td className="px-3 py-3 text-right text-small whitespace-nowrap text-ink-2 tabular-nums">{item.date && formatShortDate(item.date)}</td>
      <td className="py-3 pr-1 pl-3">
        <div className="flex items-center justify-end gap-1">
          <Link to={paths.project(project.id)} className={buttonClassName({ variant: 'secondary' })}>
            <FolderIcon size={16} />
            Abrir
          </Link>
          <ActionMenu
            label={`Ações de ${project.title}`}
            items={[
              ...(project.plan.length > 0 ? [{ label: 'Copiar plano', onSelect: copyPlan }] : []),
              { label: 'Ver organização', onSelect: () => navigate(paths.organization(project.organization.id)) },
            ]}
          />
        </div>
      </td>
    </tr>
  );
};

const ProjectTable = ({ items, today }: { items: ProjectListItem[]; today: IsoDate }) => (
  <div className="relative overflow-x-auto">
    <table className="w-full min-w-[760px] table-fixed border-collapse text-left">
      <colgroup>
        <col className="w-[38%]" />
        <col className="w-[20%]" />
        <col className="w-[19%]" />
        <col className="w-[11%]" />
        <col className="w-[128px]" />
      </colgroup>
      <thead>
        <tr className="border-b border-line">
          <th scope="col" className={HEADER_CELL}>
            Projeto
          </th>
          <th scope="col" className={HEADER_CELL}>
            {CLASS_LABELS.class}
          </th>
          <th scope="col" className={HEADER_CELL}>
            Próxima etapa
          </th>
          <th scope="col" className={cn(HEADER_CELL, 'text-right')}>
            Data
          </th>
          <th scope="col" className={cn(HEADER_CELL, 'text-right')}>
            <span className="sr-only">Ações</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line border-b border-line">
        {items.map((item) => (
          <ProjectTableRow key={item.project.id} item={item} today={today} />
        ))}
      </tbody>
    </table>
  </div>
);

const ProjectsView = () => {
  const { items, today, isPending, error, refetch } = useProjectsList();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('estado') as Filter | null;
  const overdueCount = items.filter((item) => item.overdue).length;
  // "Com atraso" só existe como aba enquanto houver atraso; um link antigo cai em Todos.
  const filter: Filter = requested && FILTERS.includes(requested) && (requested !== 'atrasados' || overdueCount > 0) ? requested : 'todos';
  const setFilter = (value: Filter) => setSearchParams(value === 'todos' ? {} : { estado: value }, { replace: true });

  if (isPending) return <LoadingState />;
  // Uma releitura que falha não apaga a lista que já está na tela.
  if (!today || (error && items.length === 0)) return <ErrorState error={error} onRetry={refetch} />;

  if (items.length === 0) {
    return (
      <EmptyState
        title="Nenhuma proposta ainda"
        description="Escolha uma demanda no cardápio e proponha para uma das suas turmas. A resposta da organização aparece aqui."
        action={
          <Link to={paths.menu} className={buttonClassName({ variant: 'primary' })}>
            <TrayIcon size={16} />
            Abrir o cardápio
          </Link>
        }
      />
    );
  }

  const count = (value: Filter) => items.filter((item) => matchesFilter(item, value)).length;
  const visible = items.filter((item) => matchesFilter(item, filter));

  // O prazo mais próximo entre todos, não o do primeiro da lista: a ordem agrupa por estado.
  const nextDue = items.flatMap((item) => (item.next ? [item.next.dueAt] : [])).sort()[0];

  return (
    <>
      <div className="mb-8">
        <StatTiles
          items={[
            { value: count('propostas'), label: 'aguardando resposta' },
            { value: count('planejamento'), label: 'em negociação' },
            { value: count('andamento'), label: 'em andamento' },
            { value: nextDue ? formatShortDate(nextDue) : '–', label: 'próximo prazo' },
          ]}
        />
      </div>
      <FilterBar label="Filtrar projetos" onClear={filter !== 'todos' ? () => setFilter('todos') : undefined} className="mb-4">
        <FilterDropdown
          label="Estado"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'todos', label: 'Todos', count: items.length },
            { value: 'propostas', label: 'Aguardando resposta', count: count('propostas') },
            { value: 'planejamento', label: 'Em negociação', count: count('planejamento') },
            { value: 'andamento', label: 'Em andamento', count: count('andamento') },
            { value: 'concluidos', label: 'Concluídos', count: count('concluidos') },
            { value: 'encerradas', label: 'Recusadas e desistências', count: count('encerradas') },
            ...(overdueCount > 0 ? [{ value: 'atrasados' as const, label: 'Com atraso', count: overdueCount }] : []),
          ]}
        />
      </FilterBar>

      {overdueCount > 0 && filter !== 'atrasados' && (
        <p className="mt-4 text-small text-ink-2">
          {overdueCount === 1 ? '1 projeto atrasado, ' : `${pluralize(overdueCount, 'projeto atrasado', 'projetos atrasados')}, `}
          <button type="button" onClick={() => setFilter('atrasados')} className={textLinkClassName}>
            {overdueCount === 1 ? 'ver qual' : 'ver quais'}
          </button>
          .
        </p>
      )}

      <div className="mt-4">
        {visible.length > 0 ? <ProjectTable items={visible} today={today} /> : <p className="py-6 text-small text-ink-3">Nenhum projeto neste estado.</p>}
      </div>
    </>
  );
};

export const ProjectsPage = () => (
  <Page title="Projetos" subtitle="Suas propostas e seus projetos. A proposta vira projeto quando você registra no SIGAA.">
    <ProjectsView />
  </Page>
);
