import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { ArrowRightIcon, BellIcon, CheckIcon, FolderIcon } from '@/components/ui/icons';
import { formatShortDate, isLinkWindowOpen } from '@/domain/calendar';
import type { DisciplineMatch } from '@/domain/matching';
import { NO_SKILLS_LABEL } from '../utils/demandPresentation';
import type { SemesterCalendar } from '@/domain/types';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { paths } from '@/routes/paths';
import { Tag } from '@/components/ui/tag';
import { cn } from '@/utils/cn';
import { useToggleWatch } from '../useDemands';
import type { DemandDetail } from '../types';

const Panel = ({ children }: { children: ReactNode }) => <div className="rounded-lg border border-line p-5">{children}</div>;

const Fine = ({ children }: { children: ReactNode }) => <p className="mt-3 text-small text-ink-3">{children}</p>;

interface DecisionPanelProps {
  detail: DemandDetail;
  /** O projeto do docente com esta demanda ainda está em aberto. */
  isMyProject: boolean;
  best: DisciplineMatch<DisciplineWithUsage> | undefined;
  calendar: SemesterCalendar;
  hasDisciplines: boolean;
  onAdopt: () => void;
}

/**
 * A coluna da decisão. Demanda livre vai direto para a turma; a que já está com
 * outra turma só permite pedir aviso. Cada estado tem uma única ação primária.
 */
export const DecisionPanel = ({ detail, isMyProject, best, calendar, hasDisciplines, onAdopt }: DecisionPanelProps) => {
  const watch = useToggleWatch();
  const { demand } = detail;

  const watchError = watch.isError && (
    <p role="alert" className="mt-3 text-small text-critical">
      {watch.error.message}
    </p>
  );

  // Um projeto meu já encerrado continua a um clique, qualquer que seja o estado da demanda.
  const previousProject = detail.projectId && (
    <Link to={paths.project(detail.projectId)} className={cn(buttonClassName({ variant: 'secondary', fullWidth: true }), 'mt-2')}>
      <FolderIcon size={16} />
      Ver o projeto anterior
    </Link>
  );

  if (isMyProject && detail.projectId) {
    return (
      <Panel>
        <p className="text-h4">Esta demanda é um projeto seu</p>
        <p className="mt-1 text-small text-ink-2">Acompanhe as etapas e o plano no projeto.</p>
        <Link to={paths.project(detail.projectId)} className={cn(buttonClassName({ variant: 'primary', fullWidth: true }), 'mt-4')}>
          <FolderIcon size={16} />
          Abrir projeto
        </Link>
      </Panel>
    );
  }

  if (demand.status === 'in-project') {
    return (
      <Panel>
        <Tag tone="neutral">Em projeto</Tag>
        <p className="mt-2.5 text-h4">Outra turma está com esta demanda</p>
        <p className="mt-1 text-small text-ink-2">Ela volta para o cardápio quando o projeto encerrar, ou se o docente desistir antes do registro no SIGAA.</p>
        <Button variant="primary" size="lg" fullWidth className="mt-5" disabled={watch.isPending} onClick={() => watch.mutate(demand.id)}>
          {demand.watching ? (
            <>
              <CheckIcon size={16} />
              Aviso ligado
            </>
          ) : (
            <>
              <BellIcon size={16} />
              Avise-me se liberar
            </>
          )}
        </Button>
        {previousProject}
        <Fine>{demand.watching ? 'Você recebe um aviso quando ela voltar para o cardápio. Clique de novo para desligar.' : 'O aviso aparece aqui no portal.'}</Fine>
        {watchError}
      </Panel>
    );
  }

  const windowOpen = isLinkWindowOpen(calendar);

  return (
    <Panel>
      <Tag tone="positive">Livre no cardápio</Tag>
      <p className="mt-2.5 text-h4">
        {!hasDisciplines
          ? 'Nenhuma turma cadastrada ainda'
          : best?.fits
            ? `Combina com ${best.discipline.name}`
            : best?.aboveLevel
              ? 'Acima do nível das suas turmas'
              : best?.noVerdict
                ? NO_SKILLS_LABEL
                : 'Não combina com suas turmas'}
      </p>
      {best && hasDisciplines && (
        <p className="mt-1 text-small text-ink-2">
          {best.noVerdict
            ? best.aboveLevel
              ? 'A demanda pede mais do que a altura do curso das suas turmas. As competências dela ainda não foram definidas.'
              : 'Sem elas não dá para dizer se combina com as suas turmas. Leia o problema para decidir.'
            : best.aboveLevel && !best.fits
            ? `A turma cobre ${best.covered.length} de ${demand.skills.length} competências, mas a demanda pede mais do que a altura do curso dela.`
            : `Cobre ${best.covered.length} de ${demand.skills.length} competências pedidas.`}
        </p>
      )}
      <Button variant="primary" size="lg" fullWidth className="mt-5" disabled={!windowOpen} onClick={onAdopt}>
        Levar para uma disciplina
        <ArrowRightIcon size={16} />
      </Button>
      {previousProject}
      {demand.watching && (
        <Button variant="secondary" fullWidth className="mt-2" disabled={watch.isPending} onClick={() => watch.mutate(demand.id)}>
          <CheckIcon size={16} />
          Desligar aviso de liberação
        </Button>
      )}
      <Fine>
        {windowOpen
          ? 'Você escolhe a turma e as equipes antes de criar o projeto.'
          : `O prazo de ${calendar.id} para levar demandas terminou em ${formatShortDate(calendar.linkDeadline)}.`}
      </Fine>
      {watchError}
    </Panel>
  );
};
