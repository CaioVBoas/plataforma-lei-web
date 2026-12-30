import { CLASS_LABELS } from '@/content/glossary';
import { Link, useParams } from 'react-router-dom';
import { PendingState, QueryView } from '@/components/feedback/queryStates';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { ContactEmail } from '@/components/ui/contactEmail';
import { CoverBanner } from '@/components/ui/coverBanner';
import { ArrowRightIcon, MailIcon } from '@/components/ui/icons';
import { Page } from '@/components/ui/page';
import { SideCard, SideFact } from '@/components/ui/sideCard';
import { Tag } from '@/components/ui/tag';
import { hasLeft } from '@/domain/deletedAccount';
import { canWithdraw, isOverdue, nextStep, projectStage } from '@/domain/projectLifecycle';
import { useCalendar } from '@/features/calendar/useCalendar';
import { MilestoneTimeline } from '@/features/projects/shared/components/milestoneTimeline';
import { MilestoneTrack } from '@/features/projects/shared/components/milestoneTrack';
import { ADOPTION_COPY, milestoneDateLine, STAGE_COPY } from '@/features/projects/shared/utils/projectPresentation';
import { AgreementPanel } from '@/features/projects/shared/panel/agreementPanel';
import { demandCover } from '@/lib/covers';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { pluralize } from '@/utils/format';
import { DeliveryConfirmation } from './components/deliveryConfirmation';
import { WithdrawProject } from './components/withdrawProject';
import type { OrgProjectDetail } from './types';
import { useOrgProfile, useOrgProject } from './useOrgPortal';
import { ORG_FACING_MILESTONES, ORG_MILESTONE_COPY, ORG_PAUSED_COPY } from './utils/orgPresentation';

/**
 * O projeto visto pela organização: em que etapa a turma está, o que vem a
 * seguir e com quem falar. O plano e as anotações ficam com o docente.
 */
const ProjectView = ({ project, today }: { project: OrgProjectDetail; today: string }) => {
  const stage = STAGE_COPY[projectStage(project)];
  const paused = projectStage(project) === 'paused';
  const next = nextStep(project);
  const { data: profile } = useOrgProfile();
  const cover = profile && demandCover(project.demandId, profile.organization.id, profile.organization.cover);

  const overdue = next ? isOverdue(next, today) : false;

  return (
    <Page
      title={project.title}
      eyebrow={`${project.stage === 'registered' ? 'Projeto de extensão' : 'Turma aceita'} · ${project.semester}`}
      back={{ to: paths.orgProjects, label: 'Projetos' }}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Tag tone={stage.tone}>{stage.label}</Tag>
          <span>
            {project.disciplineName} · {project.teacherName} · {project.semester}
          </span>
        </span>
      }
    >
      {cover && <CoverBanner cover={cover} />}
      <MilestoneTrack milestones={project.milestones} className="mb-5" />

      {/* A mesma faixa do topo do projeto do docente, sem a ação: quem registra cada etapa é ele. */}
      {paused ? (
        <section className="rounded-lg border border-line bg-canvas p-5 sm:p-6">
          <p className="text-h4">{ORG_PAUSED_COPY}</p>
        </section>
      ) : next ? (
        <section className="rounded-lg border border-line bg-canvas p-5 sm:p-6">
          <p className={cn('text-small font-medium', overdue ? 'text-caution' : 'text-ink-3')}>Próximo passo · {milestoneDateLine(next, today, true)}</p>
          <p className="mt-1.5 text-h4">{ORG_MILESTONE_COPY[next.id].title}</p>
          <p className="mt-1 text-small text-ink-2">{ORG_MILESTONE_COPY[next.id].description}</p>
          <p className="mt-3 text-small font-medium text-ink">
            {!ORG_FACING_MILESTONES.includes(next.id)
              ? 'Esta etapa é do docente. Vocês não precisam fazer nada agora.'
              : hasLeft(project.teacherName)
                ? 'Esta etapa conta com vocês, mas o docente saiu da plataforma. Para combinar a data, falem com o L.E.I.'
                : 'Esta etapa conta com vocês: o docente vai combinar a data pelo contato ao lado.'}
          </p>
        </section>
      ) : (
        project.outcome && (
          <section className="rounded-lg border border-line bg-canvas p-5 sm:p-6">
            <p className="text-small font-medium text-ink-3">O que ficou com vocês</p>
            <p className="mt-1.5 text-h4">{project.outcome.summary}</p>
            <p className="mt-1 text-small text-ink-2">{ADOPTION_COPY[project.outcome.adoption]}.</p>
            <DeliveryConfirmation project={project} />
          </section>
        )
      )}

      <div className="mt-10 grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <AgreementPanel side="organization" project={project} className="mb-10 scroll-mt-20" />
          <h2 className="mb-1 text-h3 text-ink">Etapas</h2>
          <p className="mb-6 text-small text-ink-2">São sempre seis etapas. O docente registra cada uma; vocês acompanham por aqui.</p>
          <MilestoneTimeline milestones={project.milestones} today={today} copy={ORG_MILESTONE_COPY} paused={paused} />
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-20 lg:self-start">
          <SideCard title={project.stage === 'registered' ? 'Turma no projeto' : 'Turma aceita'}>
            <dl>
              <SideFact label={CLASS_LABELS.class}>{project.disciplineName}</SideFact>
              <SideFact label="Equipes">{pluralize(project.teams, 'equipe', 'equipes')}</SideFact>
            </dl>
          </SideCard>
          <SideCard title="Docente responsável">
            <dl>
              <SideFact label="Nome">{project.teacherName}</SideFact>
              <SideFact label="E-mail">
                <ContactEmail email={project.teacherEmail} name={project.teacherName} />
              </SideFact>
              {project.teacherPhone && <SideFact label="Telefone">{project.teacherPhone}</SideFact>}
              {project.coTeachers.length > 0 && <SideFact label="Divide a turma com">{project.coTeachers.join(', ')}</SideFact>}
            </dl>
            {project.teacherEmail && (
              <a href={`mailto:${project.teacherEmail}`} className={cn(buttonClassName({ variant: 'primary', size: 'xl', fullWidth: true }), 'mt-4')}>
                <MailIcon size={20} />
                Escrever ao docente
              </a>
            )}
          </SideCard>
          {canWithdraw(project, 'organization') && <WithdrawProject project={project} />}
          {project.hasDemand && (
            <Link to={paths.orgDemand(project.demandId)} className={buttonClassName({ variant: 'secondary', fullWidth: true })}>
              Ver a demanda
              <ArrowRightIcon size={16} />
            </Link>
          )}
        </aside>
      </div>
    </Page>
  );
};

export const OrgProjectPage = () => {
  const { projectId = '' } = useParams();
  const projectQuery = useOrgProject(projectId);
  const calendarQuery = useCalendar();
  return (
    <QueryView query={projectQuery}>
      {(project) => (calendarQuery.data ? <ProjectView project={project} today={calendarQuery.data.today} /> : <PendingState queries={[calendarQuery]} />)}
    </QueryView>
  );
};
