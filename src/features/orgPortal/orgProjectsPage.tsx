import { CLASS_LABELS } from '@/content/glossary';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PendingState } from '@/components/feedback/queryStates';
import { cardGridClassName } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/emptyState';
import { FilterBar } from '@/components/ui/filterBar';
import { FilterDropdown } from '@/components/ui/filterDropdown';
import { SearchInput } from '@/components/ui/formControls';
import { InfoBanner } from '@/components/ui/infoBanner';
import { Page } from '@/components/ui/page';
import { projectStage, type ProjectStage } from '@/domain/projectLifecycle';
import { useCalendar } from '@/features/calendar/useCalendar';
import { normalizeText } from '@/utils/format';
import { OrgProjectCard } from './components/orgProjectCard';
import { ProposalSection } from './components/proposalSection';
import { SubmitDemandLink } from './components/submitDemandLink';
import type { OrgProjectSummary } from './types';
import { useOrgDemands, useOrgProjects } from './useOrgPortal';

type Filter = 'todos' | 'planejamento' | 'andamento' | 'pausados' | 'concluidos';

const FILTERS: Filter[] = ['todos', 'planejamento', 'andamento', 'pausados', 'concluidos'];
const STAGE_BY_FILTER: Record<Exclude<Filter, 'todos'>, ProjectStage> = { planejamento: 'planning', andamento: 'running', pausados: 'paused', concluidos: 'done' };
const LABELS: Record<Filter, string> = { todos: 'Todos', planejamento: 'Em negociação', andamento: 'Em andamento', pausados: 'Pausados', concluidos: 'Concluídos' };

const HELP: Record<Filter, string> = {
  todos: 'Cada turma aceita trabalha num problema de vocês. São seis etapas.',
  planejamento: 'Vocês aceitaram. O docente revisa o plano e marca a primeira reunião.',
  andamento: 'A turma trabalha. Vocês veem as duas entregas.',
  pausados: 'O docente saiu da plataforma e o projeto parou.',
  concluidos: 'Já terminaram. Veja o que ficou com vocês.',
};

const TITLE = 'Projetos';
const SUBTITLE = 'As turmas que trabalham, ou já trabalharam, nos problemas de vocês.';

export const OrgProjectsPage = () => {
  const projectsQuery = useOrgProjects();
  const projects = projectsQuery.data;
  const calendarQuery = useCalendar();
  const calendar = calendarQuery.data;
  const demandsQuery = useOrgDemands();
  const demands = demandsQuery.data;
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');

  if (!projects || !demands || !calendar) {
    return (
      <Page title={TITLE} subtitle={SUBTITLE}>
        <PendingState queries={[projectsQuery, demandsQuery, calendarQuery]} />
      </Page>
    );
  }

  const proposals = demands.flatMap((demand) => demand.proposals.map((proposal) => ({ proposal, demandTitle: demand.title })));
  const proposalSection = proposals.length > 0 && <ProposalSection items={proposals} className="mb-10" />;

  if (projects.length === 0) {
    return (
      <Page title={TITLE} subtitle={SUBTITLE}>
        {proposalSection || (
          <EmptyState
            title="Nenhuma turma aceita ainda"
            description="Quando um docente pedir uma demanda de vocês para a turma, o pedido aparece aqui para vocês aceitarem ou recusarem."
            action={<SubmitDemandLink />}
          />
        )}
      </Page>
    );
  }

  const requested = searchParams.get('estado') as Filter | null;
  const filter: Filter = requested && FILTERS.includes(requested) ? requested : 'todos';
  const matches = (project: OrgProjectSummary, value: Filter) => value === 'todos' || projectStage(project) === STAGE_BY_FILTER[value];
  const count = (value: Filter) => projects.filter((project) => matches(project, value)).length;
  const stopped = (project: OrgProjectSummary) => ['paused', 'done'].includes(projectStage(project));
  // Primeiro o que está em curso, depois os pausados e concluídos, do mais recente ao mais antigo.
  const param = (key: string) => searchParams.get(key) ?? 'todos';
  const setParam = (key: string, value: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === 'todos') next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  const discipline = param('disciplina');
  const teacher = param('docente');
  const semester = param('semestre');
  const uniq = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));
  const term = normalizeText(search.trim());
  const passesRow = (project: OrgProjectSummary) =>
    (discipline === 'todos' || project.disciplineName === discipline) &&
    (teacher === 'todos' || project.teacherName === teacher) &&
    (semester === 'todos' || project.semester === semester) &&
    (!term || normalizeText(`${project.title} ${project.disciplineName} ${project.teacherName}`).includes(term));
  const narrowing = discipline !== 'todos' || teacher !== 'todos' || semester !== 'todos' || Boolean(term);
  const filtering = narrowing || filter !== 'todos';
  const visible = projects
    .filter((project) => matches(project, filter) && passesRow(project))
    .sort((a, b) => Number(stopped(a)) - Number(stopped(b)) || b.semester.localeCompare(a.semester));

  return (
    <Page title={TITLE} subtitle={SUBTITLE}>
      {proposalSection}
      <FilterBar label="Filtrar projetos" onClear={filtering ? () => {
          setSearch('');
          setSearchParams({}, { replace: true });
        } : undefined}>
        <SearchInput
          aria-label="Buscar projetos"
          placeholder="Buscar projeto"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <FilterDropdown
          label="Mostrar"
          value={filter}
          onChange={(value) => setParam('estado', value)}
          options={FILTERS.map((value) => ({ value, label: LABELS[value], count: count(value) }))}
        />
        <FilterDropdown
          label={CLASS_LABELS.class}
          value={discipline}
          onChange={(value) => setParam('disciplina', value)}
          options={[{ value: 'todos', label: 'Todas' }, ...uniq(projects.map((project) => project.disciplineName)).map((name) => ({ value: name, label: name }))]}
        />
        <FilterDropdown
          label="Docente"
          value={teacher}
          onChange={(value) => setParam('docente', value)}
          options={[{ value: 'todos', label: 'Todos' }, ...uniq(projects.map((project) => project.teacherName)).map((name) => ({ value: name, label: name }))]}
        />
        <FilterDropdown
          label="Semestre"
          value={semester}
          onChange={(value) => setParam('semestre', value)}
          options={[
            { value: 'todos', label: 'Todos' },
            ...uniq(projects.map((project) => project.semester))
              .reverse()
              .map((value) => ({ value, label: value })),
          ]}
        />
      </FilterBar>
      <InfoBanner className="mb-8">{HELP[filter]}</InfoBanner>
      {visible.length > 0 ? (
        <ul className={cardGridClassName}>
          {visible.map((project) => (
            <li key={project.id}>
              <OrgProjectCard project={project} today={calendar.today} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={narrowing ? 'Nada com esses filtros' : `Nada em "${LABELS[filter]}"`}
          description={narrowing ? 'Mude ou limpe os filtros para ver outras turmas.' : 'Nenhuma turma aceita neste estado agora.'}
        />
      )}
    </Page>
  );
};
