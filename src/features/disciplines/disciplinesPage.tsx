import { CLASS_LABELS } from '@/content/glossary';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { QueryView } from '@/components/feedback/queryStates';
import { useToast } from '@/components/feedback/toastContext';
import { ActionMenu, type ActionMenuItem } from '@/components/ui/actionMenu';
import { Button } from '@/components/ui/button';
import { FilterBar } from '@/components/ui/filterBar';
import { FilterDropdown } from '@/components/ui/filterDropdown';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { EmptyState } from '@/components/ui/emptyState';
import { PlusIcon, TrashIcon } from '@/components/ui/icons';
import { aboveRowLink, Item, ItemList } from '@/components/ui/itemList';
import { Page } from '@/components/ui/page';
import type { Demand, Project } from '@/domain/types';
import { StatTiles } from '@/components/ui/profileHeader';
import { useMenu } from '@/features/demands/useDemands';
import { useProjects } from '@/features/projects/shared/hooks/useProjects';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { joinWithAnd, pluralize } from '@/utils/format';
import { NewDisciplineModal } from './components/newDisciplineModal';
import { useDisciplines, useRemoveDiscipline } from './useDisciplines';
import type { DisciplineWithUsage } from './types';
import { isAccepted } from '@/domain/projectLifecycle';
import { disciplineFacts, projectsLabel } from './utils/disciplinePresentation';
import { matchingDemands } from './utils/matchingDemands';

type SemesterTab = 'atual' | 'anteriores';

interface DisciplineItemProps {
  discipline: DisciplineWithUsage;
  matches: number;
  projects: number;
  /** Proposta ou projeto em qualquer estado: o servidor guarda o registro e não remove a turma. */
  hasRecords: boolean;
}

/** Três linhas: nome, fatos da turma e ocupação. Ementa, competências e formulário ficam no detalhe. */
const DisciplineItem = ({ discipline, matches, projects, hasRecords }: DisciplineItemProps) => {
  const navigate = useNavigate();
  const toast = useToast();
  const remove = useRemoveDiscipline();
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const actions: ActionMenuItem[] = [];
  // Só turmas do semestre atual têm formulário; as antigas guardam o histórico como está.
  if (discipline.isCurrent) actions.push({ label: 'Editar', onSelect: () => navigate(paths.disciplineEdit(discipline.id)) });
  if (!hasRecords) {
    actions.push({
      label: 'Remover',
      destructive: true,
      onSelect: () => setConfirmingRemove(true),
    });
  }

  const matchesText = pluralize(matches, 'demanda compatível', 'demandas compatíveis');

  return (
    <>
    <Item
      to={paths.discipline(discipline.id)}
      label={discipline.name}
      anchor={<span className="w-16 pt-1 text-small whitespace-nowrap text-ink-2 tabular-nums">{discipline.code || '–'}</span>}
      menu={<ActionMenu label={`Ações de ${discipline.name}`} items={actions} />}
    >
      <p className="truncate text-h4">{discipline.name}</p>
      <p className="mt-1 truncate text-small text-ink-2">
        {discipline.isCurrent ? disciplineFacts(discipline) : `${discipline.semester} · ${disciplineFacts(discipline)}`}
        {discipline.coTeachers.length > 0 && ` · com ${joinWithAnd(discipline.coTeachers.map((teacher) => teacher.name ?? teacher.email))}`}
      </p>
      <p className="mt-1 truncate text-small text-ink-2">
        {discipline.isCurrent ? (
          <>
            <span className={discipline.activeProjects === 0 ? 'text-ink-3' : undefined}>{projectsLabel(discipline)}</span>
            <span aria-hidden="true"> · </span>
            {matches === 0 ? (
              <span className="text-ink-3">{matchesText}</span>
            ) : (
              <Link to={paths.disciplineMatches(discipline.id)} className={cn(textLinkClassName, aboveRowLink)}>
                {matchesText}
              </Link>
            )}
          </>
        ) : (
          <span className={projects === 0 ? 'text-ink-3' : undefined}>{projects === 0 ? 'Nenhum projeto' : pluralize(projects, 'projeto', 'projetos')}</span>
        )}
      </p>
    </Item>
    {confirmingRemove && (
      <ConfirmDialog
        icon={<TrashIcon size={26} />}
        title={`Remover ${discipline.name}?`}
        description="A turma sai da sua lista e deixa de receber indicações."
        confirmLabel="Sim, remover"
        confirmIcon={<TrashIcon size={20} />}
        cancelLabel="Não, manter"
        pending={remove.isPending}
        pendingLabel="Removendo"
        onConfirm={() =>
          remove.mutate(discipline.id, {
            onSuccess: () => toast.show(`${discipline.name} removida.`),
            onError: (error) => toast.show(error.message),
            onSettled: () => setConfirmingRemove(false),
          })
        }
        onClose={() => setConfirmingRemove(false)}
      />
    )}
    </>
  );
};

interface GroupsProps {
  disciplines: DisciplineWithUsage[];
  menu: Demand[];
  projects: Project[];
  tab: SemesterTab;
  onCreate: () => void;
}

const DisciplineList = ({ disciplines, menu, projects, tab, onCreate }: GroupsProps) => {
  const visible = disciplines.filter((discipline) => discipline.isCurrent === (tab === 'atual'));

  if (visible.length === 0) {
    return tab === 'atual' ? (
      <EmptyState
        title={CLASS_LABELS.noClassThisSemester}
        description="Cadastre as turmas que você leciona agora. Sem elas, não dá para saber quais demandas combinam com você."
        action={
          <Button variant="primary" onClick={onCreate}>
            <PlusIcon size={16} />
            {CLASS_LABELS.registerClass}
          </Button>
        }
      />
    ) : (
      <p className="py-6 text-small text-ink-3">Nenhuma turma de semestres anteriores.</p>
    );
  }

  return (
    <ItemList flush>
      {visible.map((discipline) => (
        <DisciplineItem
          key={discipline.id}
          discipline={discipline}
          matches={discipline.isCurrent ? matchingDemands(menu, discipline).length : 0}
          projects={projects.filter((project) => project.disciplineId === discipline.id && isAccepted(project)).length}
          hasRecords={projects.some((project) => project.disciplineId === discipline.id)}
        />
      ))}
    </ItemList>
  );
};

/** O semestre em números: as turmas, o que está em curso e o que combina com elas. */
const SemesterSummary = ({ disciplines, menu }: { disciplines: DisciplineWithUsage[]; menu: Demand[] }) => {
  const current = disciplines.filter((discipline) => discipline.isCurrent);
  if (current.length === 0) return null;
  const running = current.reduce((sum, discipline) => sum + discipline.activeProjects, 0);
  // Uma demanda que combina com duas turmas conta uma vez só.
  const demands = new Set(current.flatMap((discipline) => matchingDemands(menu, discipline).map(({ demand }) => demand.id)));

  return (
    <div className="mb-8">
      <StatTiles
        items={[
          { value: current.length, label: CLASS_LABELS.activeClasses(current.length) },
          { value: running, label: running === 1 ? 'projeto em curso' : 'projetos em curso' },
          { value: demands.size, label: demands.size === 1 ? 'demanda compatível' : 'demandas compatíveis' },
        ]}
      />
    </div>
  );
};

export const DisciplinesPage = () => {
  const disciplinesQuery = useDisciplines();
  const { data: menu = [] } = useMenu();
  const { data: projects = [] } = useProjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const creating = searchParams.get('nova') === '1';
  const tab: SemesterTab = searchParams.get('semestre') === 'anteriores' ? 'anteriores' : 'atual';

  const updateParams = (changes: Record<string, string | null>) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null) params.delete(key);
          else params.set(key, value);
        }
        return params;
      },
      { replace: true },
    );
  const setCreating = (open: boolean) => updateParams({ nova: open ? '1' : null });

  const disciplines = disciplinesQuery.data ?? [];
  const currentSemester = disciplines.find((discipline) => discipline.isCurrent)?.semester ?? 'Este semestre';

  return (
    <Page
      title={CLASS_LABELS.classes}
      subtitle="Suas turmas e as demandas que combinam com cada uma."
      actions={
        <Button variant="primary" onClick={() => setCreating(true)}>
          <PlusIcon size={16} />
          {CLASS_LABELS.newClass}
        </Button>
      }
    >
      <SemesterSummary disciplines={disciplines} menu={menu} />
      <FilterBar
        label="Filtrar turmas"
        onClear={tab !== 'atual' ? () => updateParams({ semestre: null }) : undefined}
        className="mb-4"
      >
        <FilterDropdown
          label="Semestre"
          value={tab}
          onChange={(value) => updateParams({ semestre: value === 'anteriores' ? 'anteriores' : null })}
          options={[
            { value: 'atual', label: currentSemester },
            { value: 'anteriores', label: 'Semestres anteriores' },
          ]}
        />
      </FilterBar>
      <QueryView query={disciplinesQuery}>
        {(loaded) => <DisciplineList disciplines={loaded} menu={menu} projects={projects} tab={tab} onCreate={() => setCreating(true)} />}
      </QueryView>
      {creating && <NewDisciplineModal onClose={() => setCreating(false)} />}
    </Page>
  );
};
