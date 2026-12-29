import heroPhoto from '@/assets/portal/capa/ponte-capibaribe.webp';
import { PendingState } from '@/components/feedback/queryStates';
import { ActionTile } from '@/components/ui/actionTile';
import { cardGridClassName, tileGridClassName } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/emptyState';
import { BellIcon, FolderIcon, PencilIcon, PlusIcon, TrayIcon } from '@/components/ui/icons';
import { Page, Section } from '@/components/ui/page';
import { StepCard } from '@/components/ui/stepCard';
import { TutorialInvite } from '@/components/ui/tutorialInvite';
import { WelcomeHero } from '@/components/ui/welcomeHero';
import { daysBetween } from '@/domain/calendar';
import { isOverdue, nextStep, shouldRemindDelivery } from '@/domain/projectLifecycle';
import type { IsoDate, OrgAccount } from '@/domain/types';
import { useCalendar } from '@/features/calendar/useCalendar';
import { milestoneDateLine } from '@/features/projects/shared/utils/projectPresentation';
import { paths } from '@/routes/paths';
import { OrgDemandCard } from './components/orgDemandCard';
import type { OrgDemandSummary } from './types';
import { useMarkOrgTutorialSeen, useOrgAccount, useOrgDemands, useOrgProfile, useOrgProjects } from './useOrgPortal';
import { demandGuidance } from './utils/demandGuidance';
import { ORG_FACING_MILESTONES, ORG_MILESTONE_COPY } from './utils/orgPresentation';

const RECENT_ON_HOME = 4;

/** Etapa com a organização entra nos próximos passos quando falta até isso. */
const MILESTONE_AHEAD_DAYS = 21;

const count = (demands: OrgDemandSummary[], ...stages: OrgDemandSummary['stage'][]) => demands.filter((demand) => stages.includes(demand.stage)).length;

const countOnMenu = (demands: OrgDemandSummary[]) => demands.filter((demand) => demand.stage === 'open' && demand.onMenu).length;

const heroLine = (organizationName: string, demands: OrgDemandSummary[]) => {
  if (demands.length === 0) return `Boas-vindas ao PLEI. Conte o primeiro problema de ${organizationName} e o L.E.I. ajuda a levar para uma turma do CIn.`;
  const onMenu = countOnMenu(demands);
  const base = `${organizationName} no PLEI.`;
  if (onMenu > 0) return `${base} ${onMenu === 1 ? 'Uma demanda está' : `${onMenu} demandas estão`} no cardápio, à vista dos docentes do CIn.`;
  return `${base} Acompanhe aqui cada pedido, do envio ao fim do projeto.`;
};

interface OrgHomeContentProps {
  account: OrgAccount;
  organizationName: string;
  today: IsoDate;
  /** O semestre vigente. */
  semester: string;
}

const OrgHomeContent = ({ account, organizationName, today, semester }: OrgHomeContentProps) => {
  const demandsQuery = useOrgDemands();
  const projectsQuery = useOrgProjects();
  const demands = demandsQuery.data;
  const projects = projectsQuery.data;
  const firstName = account.name.split(' ')[0];
  const markSeen = useMarkOrgTutorialSeen();

  if (!demands || !projects) {
    return (
      <Page title={`Olá, ${firstName}`}>
        <PendingState queries={[demandsQuery, projectsQuery]} />
      </Page>
    );
  }

  const inReview = count(demands, 'in-review');
  const onMenu = countOnMenu(demands);
  const running = count(demands, 'in-project');
  const draft = demands.find((demand) => demand.stage === 'draft');
  const waiting = demands.filter((demand) => demandGuidance(demand).yourTurn && demand.stage !== 'draft');
  const milestones = projects.flatMap((project) => {
    const next = nextStep(project);
    return next && ORG_FACING_MILESTONES.includes(next.id) && daysBetween(today, next.dueAt) <= MILESTONE_AHEAD_DAYS ? [{ project, milestone: next }] : [];
  });

  const deliveries = projects.filter((project) => shouldRemindDelivery(project, semester));

  return (
    <Page
      title={`Olá, ${firstName}`}
      hero={
        <WelcomeHero
          photo={heroPhoto}
          title={`Olá, ${firstName}`}
          line={heroLine(organizationName, demands)}
          stats={[
            { value: inReview, label: 'em análise' },
            { value: onMenu, label: 'no cardápio' },
            { value: running, label: 'com turma' },
          ]}
        />
      }
    >
      {!account.tutorialSeen && (
        <TutorialInvite
          to={paths.orgGuide}
          text="Em dois minutos vocês entendem como uma demanda chega a uma turma do CIn."
          onDismiss={() => markSeen.mutate()}
        />
      )}

      <Section>
        <ul className={tileGridClassName}>
          <li>
            <ActionTile
              to={draft ? paths.orgEditDemand(draft.id) : paths.orgNewDemand}
              icon={draft ? <PencilIcon size={32} variant="duotone" /> : <PlusIcon size={32} variant="duotone" />}
              tone="accent"
              title={draft ? 'Terminar o rascunho' : 'Contar um problema'}
              text={draft ? `"${draft.title}" ainda não foi enviado.` : 'Uma turma do CIn pode ajudar a resolver.'}
            />
          </li>
          <li>
            <ActionTile
              to={paths.orgDemands('vez')}
              icon={<BellIcon size={32} variant="duotone" />}
              tone={waiting.length > 0 ? 'caution' : 'brand'}
              title="Ver o que espera por vocês"
              text={waiting.length > 0 ? 'Turmas, demandas devolvidas e perguntas que precisam de resposta.' : 'Nada esperando agora.'}
              badge={waiting.length > 0 ? String(waiting.length) : undefined}
            />
          </li>
          <li>
            <ActionTile to={paths.orgDemands('todas')} icon={<TrayIcon size={32} variant="duotone" />} title="Ver minhas demandas" text="Todos os problemas que vocês já contaram." />
          </li>
          <li>
            <ActionTile
              to={paths.orgProjects}
              icon={<FolderIcon size={32} variant="duotone" />}
              title="Acompanhar projetos"
              text={
                deliveries.length > 0
                  ? 'Há entrega esperando a confirmação de vocês.'
                  : milestones.length > 0
                    ? 'Uma etapa com vocês está chegando.'
                    : 'As turmas que trabalham com vocês.'
              }
              badge={deliveries.length + milestones.length > 0 ? String(deliveries.length + milestones.length) : undefined}
            />
          </li>
        </ul>
      </Section>

      <Section compact>
        {waiting.length > 0 || milestones.length > 0 || deliveries.length > 0 ? (
          <ul className={cardGridClassName}>
            {deliveries.map((project) => (
              <li key={`delivery-${project.id}`}>
                <StepCard
                  to={paths.orgProject(project.id)}
                  kind="Confirmar a entrega"
                  tone="accent"
                  title="Vocês receberam o resultado?"
                  context={`${project.title} · ${project.disciplineName}`}
                  when={`Projeto concluído em ${project.semester}`}
                />
              </li>
            ))}
            {waiting.slice(0, RECENT_ON_HOME).map((demand) => (
              <li key={demand.id}>
                <OrgDemandCard demand={demand} />
              </li>
            ))}
            {milestones.map(({ project, milestone }) => (
              <li key={`project-${project.id}`}>
                <StepCard
                  to={paths.orgProject(project.id)}
                  kind="Etapa com vocês"
                  tone={isOverdue(milestone, today) ? 'caution' : 'accent'}
                  title={ORG_MILESTONE_COPY[milestone.id].title}
                  context={`${project.title} · ${project.disciplineName}`}
                  when={milestoneDateLine(milestone, today, true)}
                  overdue={isOverdue(milestone, today)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Tudo em dia" description="Nada esperando vocês agora. Quando algo precisar de vocês, aparece aqui." />
        )}
      </Section>
    </Page>
  );
};

export const OrgHomePage = () => {
  const accountQuery = useOrgAccount();
  const profileQuery = useOrgProfile();
  const calendarQuery = useCalendar();
  const account = accountQuery.data;
  const profile = profileQuery.data;
  const calendar = calendarQuery.data;
  if (!account || !profile || !calendar) return <PendingState queries={[accountQuery, profileQuery, calendarQuery]} />;
  return <OrgHomeContent account={account} organizationName={profile.organization.name} today={calendar.today} semester={calendar.id} />;
};
