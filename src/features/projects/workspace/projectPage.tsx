import { useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QueryView } from '@/components/feedback/queryStates';
import { CoverBanner } from '@/components/ui/coverBanner';
import { Page } from '@/components/ui/page';
import { demandCover } from '@/lib/covers';
import { UnderlineTabs } from '@/components/ui/underlineTabs';
import { Tag } from '@/components/ui/tag';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { WarningNote } from '@/components/ui/warningNote';
import { isAccepted, projectStage } from '@/domain/projectLifecycle';
import type { Milestone, Project, SemesterCalendar } from '@/domain/types';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useDisciplines } from '@/features/disciplines/useDisciplines';
import { useDiscipline } from '@/features/disciplines/useDisciplines';
import { useOrganization } from '@/features/organizations/useOrganizations';
import { joinWithAnd } from '@/utils/format';
import { paths, type ProjectTab } from '@/routes/paths';
import { CompleteMilestoneModal } from './components/completeMilestoneModal';
import { MilestoneTimeline } from '../shared/components/milestoneTimeline';
import { MilestoneTrack } from '../shared/components/milestoneTrack';
import { NextStepCard } from './components/nextStepCard';
import { DemandTab } from './components/demandTab';
import { PlanTab } from './components/planTab';
import { ProjectAside } from './components/projectAside';
import { ProposalView } from './components/proposalView';
import { AgreementPanel } from '../shared/panel/agreementPanel';
import { useOpenRequests, useProject } from './useProjectWorkspace';
import { STAGE_COPY } from '../shared/utils/projectPresentation';

const TABS: { value: ProjectTab; label: string }[] = [
  { value: 'etapas', label: 'Etapas' },
  { value: 'combinado', label: 'Combinado' },
  { value: 'plano', label: 'Plano' },
  { value: 'demanda', label: 'Demanda' },
];

const isProjectTab = (value: string | null): value is ProjectTab => TABS.some((tab) => tab.value === value);

const ProjectView = ({ project, calendar }: { project: Project; calendar: SemesterCalendar }) => {
  const { data: disciplines } = useDisciplines();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('aba');
  const tab: ProjectTab = isProjectTab(requestedTab) ? requestedTab : 'etapas';
  const [completing, setCompleting] = useState<Milestone | null>(null);
  const stage = STAGE_COPY[projectStage(project)];
  const { data: discipline } = useDiscipline(project.disciplineId);
  const coTeachers = (discipline?.coTeachers ?? []).map((teacher) => teacher.name ?? teacher.email);

  const openRequests = useOpenRequests(project);

  const tabContentRef = useRef<HTMLDivElement>(null);
  // A capa que a organização enviou vale aqui também, como na página dela e na demanda.
  const { data: organizationDetail } = useOrganization(project.organization.id);
  const cover = demandCover(project.demandId, project.organization.id, organizationDetail?.organization.cover);

  const changeTab = (next: ProjectTab) => setSearchParams(next === 'etapas' ? {} : { aba: next }, { replace: true });

  // Revisar o plano acontece na aba Plano, então a ação leva até ele; as outras etapas se registram numa janela.
  const act = (milestone: Milestone) => {
    if (milestone.id !== 'plan') {
      setCompleting(milestone);
      return;
    }
    changeTab('plano');
    tabContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Page
      title={project.title}
      eyebrow={`${project.stage === 'registered' ? 'Projeto de extensão' : 'Proposta aceita'} · ${project.semester}`}
      back={{ to: paths.projects, label: 'Projetos' }}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Tag tone={stage.tone}>{stage.label}</Tag>
          <span>
            <Link to={paths.organization(project.organization.id)} className="hover:text-ink">
              {project.organization.name}
            </Link>
            {' · '}
            <Link to={paths.discipline(project.disciplineId)} className="hover:text-ink">
              {project.disciplineName}
            </Link>
            {` · ${project.semester}`}
          </span>
        </span>
      }
      meta={coTeachers.length > 0 ? `Coordenação compartilhada com ${joinWithAnd(coTeachers)}` : undefined}
    >
      {cover && <CoverBanner cover={cover} />}
      <MilestoneTrack milestones={project.milestones} className="mb-5" />
      <NextStepCard project={project} today={calendar.today} onAct={act} />
      {openRequests > 0 && tab !== 'combinado' && (
        <WarningNote className="mt-4" title={openRequests === 1 ? 'A organização pediu um ajuste' : `A organização fez ${openRequests} pedidos de ajuste`}>
          <Link to={paths.project(project.id, 'combinado')} replace className={textLinkClassName}>
            Ver no combinado
          </Link>
        </WarningNote>
      )}

      <div className="mt-10 grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div ref={tabContentRef} className="mb-7 scroll-mt-20">
            <UnderlineTabs label="Seções do projeto" value={tab} options={TABS} onChange={changeTab} />
          </div>
          {tab === 'etapas' && <MilestoneTimeline milestones={project.milestones} today={calendar.today} />}
          {/* Fica montado fora da aba: trocar de aba não pode descartar o que está sendo escrito. */}
          <div hidden={tab !== 'combinado'}>
            <AgreementPanel side="teacher" project={project} endsAt={disciplines?.find(({ id }) => id === project.disciplineId)?.dates?.endsAt} />
          </div>
          {tab === 'plano' && <PlanTab project={project} today={calendar.today} />}
          {tab === 'demanda' && <DemandTab project={project} />}
        </div>
        <ProjectAside project={project} />
      </div>

      {completing && <CompleteMilestoneModal project={project} milestone={completing} onClose={() => setCompleting(null)} />}
    </Page>
  );
};

export const ProjectPage = () => {
  const { projectId = '' } = useParams();
  const projectQuery = useProject(projectId);
  const calendarQuery = useCalendar();

  return (
    <QueryView query={projectQuery}>
      {(project) =>
        isAccepted(project) ? (
          <QueryView query={calendarQuery}>{(calendar) => <ProjectView project={project} calendar={calendar} />}</QueryView>
        ) : (
          <ProposalView project={project} />
        )
      }
    </QueryView>
  );
};
