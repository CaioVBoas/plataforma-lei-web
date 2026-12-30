import { CLASS_LABELS } from '@/content/glossary';
import { Link } from 'react-router-dom';
import cinPhoto from '@/assets/portal/inicio/cin.webp';
import { PendingState } from '@/components/feedback/queryStates';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { MascotInvite } from '@/components/ui/mascotInvite';
import { EmptyState } from '@/components/ui/emptyState';
import { cardGridClassName } from '@/components/ui/card';
import { StepCard } from '@/components/ui/stepCard';
import { TutorialInvite } from '@/components/ui/tutorialInvite';
import { WelcomeHero } from '@/components/ui/welcomeHero';
import { ArrowRightIcon, PlusIcon, TrayIcon } from '@/components/ui/icons';
import { Page } from '@/components/ui/page';
import { closedWindowSince, formatShortDate, isLinkWindowOpen, semesterWeek } from '@/domain/calendar';
import { activeInvitation, rankDemandsFor } from '@/domain/matching';
import type { Account, Demand, Project, SemesterCalendar } from '@/domain/types';
import { useAccount, useUpdateAccount } from '@/features/account/useAccount';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useMenu } from '@/features/demands/useDemands';
import { useCurrentDisciplines } from '@/features/disciplines/useDisciplines';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { useAgenda } from '@/features/projects/shared/hooks/useAgenda';
import { useProjects } from '@/features/projects/shared/hooks/useProjects';
import type { AgendaItem } from '@/features/projects/shared/utils/agenda';
import { MILESTONE_COPY, milestoneDateLine } from '@/features/projects/shared/utils/projectPresentation';
import { paths } from '@/routes/paths';
import { pluralize } from '@/utils/format';

interface NextStepsProps {
  agenda: AgendaItem[];
  invitations: Demand[];
  /** Propostas sem resposta da organização. */
  waiting: Project[];
  today: string;
}

const NextSteps = ({ agenda, invitations, waiting, today }: NextStepsProps) => {
  if (agenda.length === 0 && invitations.length === 0 && waiting.length === 0) {
    return (
      <EmptyState
        title="Nada pendente"
        description="Nenhum projeto em curso. Que tal escolher uma demanda no cardápio?"
        action={
          <Link to={paths.menu} className={buttonClassName({ variant: 'primary' })}>
            <TrayIcon size={16} />
            Abrir o cardápio
          </Link>
        }
      />
    );
  }

  return (
    <ul className={cardGridClassName}>
      {invitations.map((demand) => (
        <li key={demand.id}>
          <StepCard
            to={paths.demand(demand.id)}
            kind={demand.invitation?.automatic ? 'Indicação automática' : `Indicada por ${demand.invitation?.from.split(',')[0]}`}
            tone="accent"
            title={demand.invitation?.automatic ? 'Avaliar uma demanda que combina com sua turma' : 'Avaliar a indicação do L.E.I.'}
            context={`${demand.title} · ${demand.organization.name}`}
          />
        </li>
      ))}
      {agenda.map(({ project, milestone, overdue }) => (
        <li key={project.id}>
          <StepCard
            to={paths.project(project.id, milestone.id === 'plan' ? 'plano' : undefined)}
            kind="Etapa do projeto"
            tone={overdue ? 'caution' : 'neutral'}
            title={MILESTONE_COPY[milestone.id].title}
            context={`${project.title} · ${project.organization.name}`}
            when={milestoneDateLine(milestone, today, true)}
            overdue={overdue}
          />
        </li>
      ))}
      {waiting.map((project) => (
        <li key={project.id}>
          <StepCard to={paths.project(project.id)} kind="Proposta enviada" tone="neutral" title="Esperando a organização" context={`${project.title} · ${project.organization.name}`} />
        </li>
      ))}
    </ul>
  );
};

/** Quantas demandas livres combinam com alguma turma: é o que o Match Maker vai mostrar. */
const fittingCount = (demands: Demand[], disciplines: DisciplineWithUsage[]) =>
  new Set(disciplines.flatMap((discipline) => rankDemandsFor(demands, discipline).filter(({ match }) => match.fits).map(({ demand }) => demand.id))).size;

const inviteText = (count: number) =>
  count === 0
    ? 'Escolha uma turma e o Match Maker mostra o que combina com ela, inclusive o que combina em parte.'
    : `${pluralize(count, 'demanda combina', 'demandas combinam')} com o que suas turmas trabalham. Escolha uma turma e veja quais.`;

const semesterLine = (calendar: SemesterCalendar, disciplines: DisciplineWithUsage[]) => {
  const week = semesterWeek(calendar);
  const base =
    calendar.today < calendar.startsAt
      ? `O semestre ${calendar.id} começa em ${formatShortDate(calendar.startsAt)}.`
      : `Semana ${week.current}${week.total ? ` de ${week.total}` : ''} do semestre ${calendar.id}.`;
  if (disciplines.length === 0) return `${base} Cadastre suas turmas para começar.`;
  const deadlines = disciplines.flatMap((discipline) => (discipline.dates && isLinkWindowOpen(discipline, calendar.today) ? [discipline.dates.linkDeadline] : [])).sort();
  if (deadlines.length === 0) return base;
  const last = formatShortDate(deadlines[deadlines.length - 1]);
  return deadlines[0] === deadlines[deadlines.length - 1]
    ? `${base} Suas turmas podem receber demandas até ${last}.`
    : `${base} Cada turma tem o seu prazo para receber demandas; o último é ${last}.`;
};

const HomeContent = ({ account, calendar }: { account: Account; calendar: SemesterCalendar }) => {
  const { agenda, queries: agendaQueries } = useAgenda();
  const disciplinesQuery = useCurrentDisciplines();
  const menuQuery = useMenu();
  const disciplines = disciplinesQuery.data;
  const demands = menuQuery.data;
  const { data: projects = [] } = useProjects();
  const firstName = account.name.split(' ')[0];
  const update = useUpdateAccount();

  if (!agenda || !disciplines || !demands) {
    return (
      <Page title={`Olá, ${firstName}`}>
        <PendingState queries={[...agendaQueries, disciplinesQuery, menuQuery]} />
      </Page>
    );
  }

  const running = agenda.length;

  return (
    <Page
      title={`Olá, ${firstName}`}
      hero={
        <WelcomeHero
          photo={cinPhoto}
          title={`Olá, ${firstName}`}
          line={semesterLine(calendar, disciplines)}
          stats={[
            { value: running, label: running === 1 ? 'projeto em curso' : 'projetos em curso' },
            { value: disciplines.length, label: CLASS_LABELS.activeClasses(disciplines.length) },
          ]}
        />
      }
    >
      {disciplines.length > 0 && !closedWindowSince(disciplines, calendar.today) && (
        <MascotInvite
          title="Vamos achar o projeto da sua turma?"
          text={inviteText(fittingCount(demands, disciplines))}
          action={
            <Link to={paths.matchMaker()} className={buttonClassName({ variant: 'primary', size: 'lg' })}>
              Abrir o Match Maker
              <ArrowRightIcon size={20} />
            </Link>
          }
        />
      )}

      {!account.tutorialSeen && (
        <TutorialInvite
          to={paths.guide}
          text="Em dois minutos você entende como uma demanda vira projeto da sua turma."
          onDismiss={() => update.mutate({ tutorialSeen: true })}
        />
      )}

      {disciplines.length === 0 ? (
        <EmptyState
          title="Cadastre as turmas deste semestre"
          description="É o que a turma trabalha que decide quais demandas combinam com ela. Leva um minuto."
          action={
            <Link to={paths.newDiscipline} className={buttonClassName({ variant: 'primary' })}>
              <PlusIcon size={16} />
              {CLASS_LABELS.registerClass}
            </Link>
          }
        />
      ) : (
        <NextSteps
          agenda={agenda}
          invitations={demands.flatMap((demand) => {
            const invitation = demand.status === 'open' ? activeInvitation(demand, disciplines) : undefined;
            return invitation ? [{ ...demand, invitation }] : [];
          })}
          waiting={projects.filter((project) => project.stage === 'sent')}
          today={calendar.today}
        />
      )}
    </Page>
  );
};

export const HomePage = () => {
  const accountQuery = useAccount();
  const calendarQuery = useCalendar();
  const account = accountQuery.data;
  const calendar = calendarQuery.data;
  if (!account || !calendar) return <PendingState queries={[accountQuery, calendarQuery]} />;
  return <HomeContent account={account} calendar={calendar} />;
};
