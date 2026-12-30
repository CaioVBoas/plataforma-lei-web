import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { QueryView } from '@/components/feedback/queryStates';
import { FactGrid, Page } from '@/components/ui/page';
import { UnderlineTabs } from '@/components/ui/underlineTabs';
import { useTabParam } from '@/hooks/useTabParam';
import { ArrowUpRightIcon } from '@/components/ui/icons';
import { closedWindowSince } from '@/domain/calendar';
import { activeInvitation, rankDisciplines } from '@/domain/matching';
import { isAccepted, isOpenProposal, projectStage } from '@/domain/projectLifecycle';
import type { Project, SemesterCalendar } from '@/domain/types';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useCurrentDisciplines } from '@/features/disciplines/useDisciplines';
import { useProjects } from '@/features/projects/shared/hooks/useProjects';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { CoverBanner } from '@/components/ui/coverBanner';
import { demandCover } from '@/lib/covers';
import { paths } from '@/routes/paths';
import { ProposeDemandModal } from './components/proposeDemandModal';
import { Clarifications } from './components/clarifications';
import { DecisionPanel } from './components/decisionPanel';
import { useDemand } from './useDemands';
import type { DemandDetail } from './types';
import { DemandQuestions } from './components/demandQuestions';
import { InvitationNote } from './components/invitationNote';
import { OrganizationBrief } from './components/organizationBrief';
import { SkillsCoverage } from './components/skillsCoverage';
import { LEVEL_COPY } from '@/features/disciplines/utils/disciplinePresentation';
import { CONSTRAINT_COPY, EXPECTED_OUTCOME_TITLE, ownScopeNote, SCOPE_COPY, SEMESTER_DELIVERY } from './utils/demandPresentation';

const TABS = ['problema', 'competencias', 'perguntas', 'inspiracao', 'organizacao'] as const;

const SubBlock = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-8">
    <h3 className="mb-2.5 text-body font-semibold text-ink">{title}</h3>
    {children}
  </section>
);

const BulletList = ({ items }: { items: string[] }) => (
  <ul className="space-y-2 text-body text-ink-2">
    {items.map((item) => (
      <li key={item} className="flex gap-2.5">
        <span aria-hidden="true" className="mt-2.5 size-1 shrink-0 rounded-full bg-ink-3" />
        {item}
      </li>
    ))}
  </ul>
);

interface DemandViewProps {
  detail: DemandDetail;
  disciplines: DisciplineWithUsage[];
  calendar: SemesterCalendar;
  projects: Project[];
}

const DemandView = ({ detail, disciplines, calendar, projects }: DemandViewProps) => {
  const [proposing, setProposing] = useState(false);
  const [tab, setTab] = useTabParam(TABS);
  const { demand, organization } = detail;
  const matches = rankDisciplines(demand, disciplines);
  const best = matches[0];
  const scope = SCOPE_COPY[demand.scopeFit];
  const scopeNote = ownScopeNote(demand);
  const cover = demandCover(demand.id, organization.id, organization.cover);
  const mine = projects.filter((project) => project.demandId === demand.id);
  // A lista de projetos pode ser mais antiga que a demanda: a proposta que ainda não está nela vale como veio.
  const listed = mine.find((project) => project.id === demand.myProposal?.id);
  // Recusada, desistida ou encerrada não ocupa a coluna da decisão: a demanda pode receber outra proposta.
  const ended = demand.myProposal?.stage === 'refused' || demand.myProposal?.stage === 'withdrawn' || (listed && !isOpenProposal(listed));
  const proposal = ended ? undefined : demand.myProposal;
  const accepted = Boolean(proposal && proposal.stage !== 'sent');
  const previous = mine.find((project) => projectStage(project) === 'done');
  const invitation = demand.status === 'open' ? activeInvitation(demand, disciplines) : undefined;

  return (
    <Page
      title={demand.title}
      eyebrow={`${demand.organization.name} · ${demand.organization.type}`}
      back={proposal ? { to: paths.project(proposal.id), label: proposal.stage === 'registered' ? 'Projeto' : 'Proposta' } : { to: paths.menu, label: 'Cardápio' }}
      subtitle={demand.problem}
    >
      {cover && <CoverBanner cover={cover} />}
      {invitation && <InvitationNote invitation={invitation} reason={demand.match?.reason} />}

      <div className="grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <FactGrid
            columns={2}
            items={[
              { label: 'Quem sente', value: demand.affectedPublic },
              { label: 'Reuniões', value: demand.meetingCadence },
              { label: 'Semestre', value: <span className={scope.tone === 'caution' ? 'text-caution' : undefined}>{scope.label}</span> },
              { label: 'Altura do curso', value: `${LEVEL_COPY[demand.level].label}, ${LEVEL_COPY[demand.level].periods}` },
            ]}
          />

          <UnderlineTabs
            label="Sobre a demanda"
            value={tab}
            onChange={setTab}
            className="mt-10 mb-7"
            options={[
              { value: 'problema', label: 'Problema' },
              { value: 'competencias', label: 'Competências', count: demand.skills.length },
              { value: 'perguntas', label: 'Perguntas', count: demand.questions.length },
              ...(demand.references.length > 0 ? [{ value: 'inspiracao' as const, label: 'Para se inspirar' }] : []),
              { value: 'organizacao', label: 'Organização' },
            ]}
          />

          {tab === 'problema' && (
            <>
              <p className="text-body text-ink-2">{demand.description}</p>

              {demand.clarifications && demand.clarifications.length > 0 && (
                <SubBlock title="Perguntas da análise">
                  <Clarifications items={demand.clarifications} />
                </SubBlock>
              )}

              <SubBlock title="O que a organização oferece">
                <BulletList items={demand.offers} />
              </SubBlock>

              {demand.expectedOutcome && (
                <SubBlock title={EXPECTED_OUTCOME_TITLE}>
                  <p className="text-body text-ink-2">{demand.expectedOutcome}</p>
                </SubBlock>
              )}

              <SubBlock title="O que cabe no semestre">
                <div className="space-y-2 text-body text-ink-2">
                  {scopeNote && <p>{scopeNote}</p>}
                  <p>{SEMESTER_DELIVERY}</p>
                </div>
              </SubBlock>

              {demand.limitations && demand.limitations.length > 0 && (
                <SubBlock title="Limites que a organização contou">
                  <BulletList items={demand.limitations} />
                </SubBlock>
              )}

              {demand.risks && demand.risks.length > 0 && (
                <SubBlock title="Riscos apontados pela análise">
                  <BulletList items={demand.risks} />
                </SubBlock>
              )}

              {demand.constraints.length > 0 && (
                <SubBlock title="Antes de aceitar">
                  <ul className="space-y-2">
                    {demand.constraints.map((constraint) => (
                      <li key={constraint} className="text-body text-ink-2">
                        <span className="font-medium text-ink">{CONSTRAINT_COPY[constraint].label}.</span> {CONSTRAINT_COPY[constraint].detail}
                      </li>
                    ))}
                  </ul>
                </SubBlock>
              )}
            </>
          )}

          {tab === 'competencias' && <SkillsCoverage skills={demand.skills} matches={matches} />}

          {tab === 'perguntas' && <DemandQuestions demand={demand} isMyProject={accepted} />}

          {tab === 'inspiracao' && (
            <>
              <p className="mb-4 text-small text-ink-2">Soluções parecidas que já existem. A turma não precisa começar do zero.</p>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {demand.references.map((reference) => (
                  <li key={reference.name}>
                    <a
                      href={reference.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-full flex-col rounded-lg bg-canvas px-4 py-3.5 transition-colors duration-150 hover:bg-fill"
                    >
                      <span className="flex items-center justify-between gap-3 text-body font-medium text-ink">
                        {reference.name}
                        <ArrowUpRightIcon size={16} className="shrink-0 text-ink-3" />
                      </span>
                      <span className="mt-1 text-small text-ink-2">{reference.description}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}

          {tab === 'organizacao' && <OrganizationBrief organization={organization} hasProject={mine.some(isAccepted)} />}
        </div>

        <aside className="-order-1 lg:sticky lg:top-20 lg:order-none lg:self-start">
          <DecisionPanel
            detail={detail}
            proposal={proposal}
            previousProjectId={previous?.id}
            best={best}
            // A indicação automática já abre a página com o motivo.
            reasonShownAbove={Boolean(invitation?.automatic)}
            calendar={calendar}
            hasDisciplines={disciplines.length > 0}
            closedSince={closedWindowSince(disciplines, calendar.today)}
            onPropose={() => setProposing(true)}
          />
        </aside>
      </div>

      {proposing && <ProposeDemandModal demand={demand} disciplines={disciplines} calendar={calendar} onClose={() => setProposing(false)} />}
    </Page>
  );
};

export const DemandPage = () => {
  const { demandId = '' } = useParams();
  const demandQuery = useDemand(demandId);
  const disciplinesQuery = useCurrentDisciplines();
  const calendarQuery = useCalendar();
  const projectsQuery = useProjects();

  return (
    <QueryView query={demandQuery}>
      {(detail) => (
        <QueryView query={disciplinesQuery}>
          {(disciplines) => (
            <QueryView query={calendarQuery}>
              {(calendar) => (
                <QueryView query={projectsQuery}>{(projects) => <DemandView detail={detail} disciplines={disciplines} calendar={calendar} projects={projects} />}</QueryView>
              )}
            </QueryView>
          )}
        </QueryView>
      )}
    </QueryView>
  );
};
