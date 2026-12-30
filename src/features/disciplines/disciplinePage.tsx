import { CLASS_LABELS } from '@/content/glossary';
import { useId, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PendingState, QueryView } from '@/components/feedback/queryStates';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { cardGridClassName } from '@/components/ui/card';
import { CheckIcon, LayersIcon, TrashIcon } from '@/components/ui/icons';
import { ItemList } from '@/components/ui/itemList';
import { FactGrid, Page, Section } from '@/components/ui/page';
import { ProfileHeader } from '@/components/ui/profileHeader';
import { Tag } from '@/components/ui/tag';
import { useCalendar } from '@/features/calendar/useCalendar';
import { DemandCard } from '@/features/demands/components/demandCard';
import { useMenu } from '@/features/demands/useDemands';
import { ProjectRow } from '@/features/projects/shared/components/projectRow';
import { useProjects } from '@/features/projects/shared/hooks/useProjects';
import { useScrollToHash } from '@/hooks/useScrollToHash';
import { paths } from '@/routes/paths';
import { pluralize } from '@/utils/format';
import { CoTeachers } from './components/coTeachers';
import { DisciplineForm } from './components/disciplineForm';
import { isLinkWindowOpen } from '@/domain/calendar';
import type { IsoDate } from '@/domain/types';
import { useDiscipline, useRemoveDiscipline, useUpdateDiscipline } from './useDisciplines';
import type { DisciplineWithUsage } from './types';
import { isAccepted } from '@/domain/projectLifecycle';
import { LEVEL_COPY, projectsLabel } from './utils/disciplinePresentation';
import { matchingDemands } from './utils/matchingDemands';
import { ConfirmDialog } from '@/components/ui/confirmDialog';

const Empty = ({ children }: { children: string }) => <p className="text-small text-ink-3">{children}</p>;

const DisciplineProjects = ({ discipline }: { discipline: DisciplineWithUsage }) => {
  const projectsQuery = useProjects();
  const calendarQuery = useCalendar();
  const projects = projectsQuery.data;
  const calendar = calendarQuery.data;
  if (!projects || !calendar) return <PendingState queries={[projectsQuery, calendarQuery]} />;
  // Recusadas e desistências ficam só em Projetos.
  const own = projects.filter((project) => project.disciplineId === discipline.id && (isAccepted(project) || project.stage === 'sent'));
  if (own.length === 0) return <Empty>Nenhum projeto nesta turma ainda. Veja as demandas que combinam logo abaixo.</Empty>;

  return (
    <ItemList>
      {own.map((project) => (
        <ProjectRow key={project.id} project={project} today={calendar.today} />
      ))}
    </ItemList>
  );
};

/** Demandas livres em que a turma cobre metade das competências e que cabem na altura do curso, como no cardápio. */
const MatchingDemands = ({ discipline }: { discipline: DisciplineWithUsage }) => {
  const menuQuery = useMenu();
  const calendarQuery = useCalendar();
  const menu = menuQuery.data;
  const calendar = calendarQuery.data;
  if (!menu || !calendar) return <PendingState queries={[menuQuery, calendarQuery]} />;
  const matches = matchingDemands(menu, discipline);
  if (matches.length === 0) {
    return (
      <Empty>
        {discipline.skills.length === 0
          ? 'Marque as competências da turma, logo abaixo, para ver aqui as demandas que combinam.'
          : 'Nenhuma demanda livre combina agora. Revise as competências da turma, logo abaixo, se ela trabalha mais coisas.'}
      </Empty>
    );
  }

  return (
    <ul className={cardGridClassName}>
      {matches.map(({ demand, match }) => (
        <li key={demand.id}>
          <DemandCard demand={demand} best={match} today={calendar.today} />
        </li>
      ))}
    </ul>
  );
};

const DisciplineSettings = ({ discipline }: { discipline: DisciplineWithUsage }) => {
  const formId = useId();
  const toast = useToast();
  const navigate = useNavigate();
  const update = useUpdateDiscipline();
  const remove = useRemoveDiscipline();
  const calendarQuery = useCalendar();
  const { data: projects } = useProjects();
  const hasRecords = projects?.some((project) => project.disciplineId === discipline.id);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const removeDiscipline = () =>
    remove.mutate(discipline.id, {
      onSuccess: () => {
        toast.show(`${discipline.name} removida.`);
        navigate(paths.disciplines, { replace: true });
      },
      onError: (error) => toast.show(error.message),
    });

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div className="p-5 sm:p-6">
        <QueryView query={calendarQuery}>
          {(calendar) => (
            <DisciplineForm
              key={discipline.id}
              formId={formId}
              discipline={discipline}
              calendar={calendar}
              onSubmit={(input) => update.mutate({ id: discipline.id, input }, { onSuccess: () => toast.show('Turma atualizada.') })}
            />
          )}
        </QueryView>
        {update.isError && (
          <p role="alert" className="mt-4 text-small text-critical">
            {update.error.message}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas px-5 py-3.5 sm:px-6">
        {hasRecords === undefined ? (
          <span />
        ) : !hasRecords ? (
          <Button variant="destructive" size="sm" onClick={() => setConfirmingRemove(true)}>
            <TrashIcon size={16} />
            Remover turma
          </Button>
        ) : (
          <span className="text-small text-ink-3">Turma com proposta ou projeto não pode ser removida: o histórico fica guardado.</span>
        )}
        <Button variant="primary" type="submit" form={formId} disabled={update.isPending || !calendarQuery.data}>
          <CheckIcon size={16} />
          Salvar alterações
        </Button>
      </div>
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
          onConfirm={removeDiscipline}
          onClose={() => setConfirmingRemove(false)}
        />
      )}
    </div>
  );
};

const RECEIVING = 'Recebendo demandas';

const classStatus = (discipline: DisciplineWithUsage, today: IsoDate) => {
  if (!discipline.isCurrent) return 'Semestre encerrado';
  if (!discipline.dates) return 'Faltam as datas';
  return isLinkWindowOpen(discipline, today) ? RECEIVING : 'Prazo encerrado';
};

/**
 * A disciplina em uma página: o resumo da turma na capa e, em seguida, os
 * projetos, as demandas que combinam, quem divide a turma e o formulário.
 */
const DisciplineView = ({ discipline }: { discipline: DisciplineWithUsage }) => {
  const { data: projects } = useProjects();
  const { data: calendar } = useCalendar();
  const status = calendar && classStatus(discipline, calendar.today);
  const projectCount = projects?.filter((project) => project.disciplineId === discipline.id && isAccepted(project)).length;
  useScrollToHash();

  return (
    <Page
      title={discipline.name}
      back={{ to: paths.disciplines, label: CLASS_LABELS.classes }}
      hero={
        <ProfileHeader
          avatar={
            <span className="flex size-[72px] items-center justify-center rounded-lg bg-monogram text-small font-semibold text-monogram-ink tabular-nums">
              {discipline.code || discipline.name.charAt(0)}
            </span>
          }
          eyebrow={`Semestre ${discipline.semester}`}
          title={discipline.name}
          meta={status && <Tag tone={status === RECEIVING ? 'positive' : 'neutral'}>{status}</Tag>}
        />
      }
    >
      <FactGrid
        columns={3}
        items={[
          { label: 'Estudantes', value: `${discipline.students} em equipes de ${discipline.teamSize}` },
          { label: 'Altura do curso', value: `${LEVEL_COPY[discipline.level].label}, ${LEVEL_COPY[discipline.level].periods}` },
          { label: 'Projetos', value: discipline.isCurrent ? projectsLabel(discipline) : projectCount === undefined ? 'Sem informação agora' : pluralize(projectCount, 'projeto', 'projetos') },
        ]}
      />
      <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Competências da turma">
        {discipline.skills.map((skill) => (
          <Tag key={skill}>{skill}</Tag>
        ))}
      </div>

      <Section id="projetos" compact>
        <DisciplineProjects discipline={discipline} />
      </Section>

      {discipline.isCurrent && (
        <Section
          id="demandas"
          title="Demandas que combinam"
          description="Livres no cardápio e compatíveis com a turma, pela sugestão automática ou pelas competências."
          compact
          aside={
            <Link to={paths.matchMaker(discipline.id)} className={buttonClassName({ variant: 'secondary' })}>
              <LayersIcon size={16} />
              Abrir no Match Maker
            </Link>
          }
        >
          <MatchingDemands discipline={discipline} />
        </Section>
      )}

      <Section id="docentes" compact>
        <CoTeachers discipline={discipline} />
      </Section>

      {discipline.isCurrent && (
        <Section id="turma" compact>
          <DisciplineSettings discipline={discipline} />
        </Section>
      )}
    </Page>
  );
};

export const DisciplinePage = () => {
  const { disciplineId = '' } = useParams();
  const disciplineQuery = useDiscipline(disciplineId);
  return <QueryView query={disciplineQuery}>{(discipline) => <DisciplineView discipline={discipline} />}</QueryView>;
};
