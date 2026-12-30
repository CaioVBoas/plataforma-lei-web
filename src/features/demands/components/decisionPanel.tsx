import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { ArrowRightIcon, BellIcon, CheckIcon, FolderIcon } from '@/components/ui/icons';
import { formatShortDate } from '@/domain/calendar';
import type { DisciplineMatch } from '@/domain/matching';
import { NO_SKILLS_LABEL, STRENGTH_COPY, SUGGESTION_ORIGIN } from '../utils/demandPresentation';
import type { Demand, IsoDate, SemesterCalendar } from '@/domain/types';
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
  /** A proposta em aberto do docente para esta demanda. */
  proposal: Demand['myProposal'];
  /** Um projeto meu com esta demanda que já encerrou. */
  previousProjectId?: string;
  best: DisciplineMatch<DisciplineWithUsage> | undefined;
  calendar: SemesterCalendar;
  hasDisciplines: boolean;
  /** O último prazo, quando o de todas as turmas já passou. */
  closedSince: IsoDate | undefined;
  /** O motivo da sugestão já está em outro ponto da página. */
  reasonShownAbove?: boolean;
  onPropose: () => void;
}

const PROPOSAL_PANEL = {
  sent: { title: 'Você propôs esta demanda', text: 'Falta a organização aceitar ou recusar.', action: 'Acompanhar a proposta' },
  negotiating: { title: 'A organização aceitou sua proposta', text: 'Combinem os detalhes e registre no SIGAA.', action: 'Abrir a proposta' },
  registered: { title: 'Esta demanda é um projeto seu', text: 'Acompanhe as etapas e o plano no projeto.', action: 'Abrir projeto' },
};

/**
 * A coluna da decisão. Demanda no cardápio recebe a proposta; a que está fora
 * só permite pedir aviso. Cada estado tem uma única ação primária.
 */
export const DecisionPanel = ({ detail, proposal, previousProjectId, best, calendar, hasDisciplines, closedSince, reasonShownAbove, onPropose }: DecisionPanelProps) => {
  const watch = useToggleWatch();
  const { demand } = detail;
  const windowOpen = !closedSince;
  const suggestion = best?.aboveLevel ? undefined : best?.suggestion;

  const watchError = watch.isError && (
    <p role="alert" className="mt-3 text-small text-critical">
      {watch.error.message}
    </p>
  );

  // Um projeto meu já encerrado continua a um clique, qualquer que seja o estado da demanda.
  const previousProject = previousProjectId && (
    <Link to={paths.project(previousProjectId)} className={cn(buttonClassName({ variant: 'secondary', fullWidth: true }), 'mt-2')}>
      <FolderIcon size={16} />
      Ver o projeto anterior
    </Link>
  );

  const mine = proposal && proposal.stage !== 'refused' && proposal.stage !== 'withdrawn' ? PROPOSAL_PANEL[proposal.stage] : undefined;
  if (proposal && mine) {
    return (
      <Panel>
        <p className="text-h4">{mine.title}</p>
        <p className="mt-1 text-small text-ink-2">{mine.text}</p>
        {proposal.stage === 'sent' && demand.status === 'full' && (
          <p className="mt-2 text-small text-caution">A organização está no limite de turmas. Ela só consegue aceitar quando um lugar voltar.</p>
        )}
        <Link to={paths.project(proposal.id)} className={cn(buttonClassName({ variant: 'primary', fullWidth: true }), 'mt-4')}>
          <FolderIcon size={16} />
          {mine.action}
        </Link>
        {demand.status === 'open' && windowOpen && (
          <Button variant="secondary" fullWidth className="mt-2" onClick={onPropose}>
            Propor com outra turma
          </Button>
        )}
        {previousProject}
      </Panel>
    );
  }

  if (demand.status === 'full') {
    return (
      <Panel>
        <Tag tone="neutral">Fora do cardápio</Tag>
        <p className="mt-2.5 text-h4">A organização está no limite de turmas</p>
        <p className="mt-1 text-small text-ink-2">Ela volta para o cardápio quando um projeto dela encerrar ou uma turma desistir.</p>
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

  return (
    <Panel>
      <Tag tone="positive">No cardápio</Tag>
      <p className="mt-2.5 text-h4">
        {!hasDisciplines
          ? 'Nenhuma turma cadastrada ainda'
          : suggestion
            ? `${STRENGTH_COPY[suggestion.strength]} com ${best?.discipline.name}`
            : best?.fits
              ? `Combina com ${best.discipline.name}`
              : best?.aboveLevel
                ? 'Acima do nível das suas turmas'
                : best?.noVerdict
                  ? NO_SKILLS_LABEL
                  : 'Não combina com suas turmas'}
      </p>
      {suggestion && (
        <>
          {!reasonShownAbove && <p className="mt-1 text-small text-ink-2">{suggestion.reason}</p>}
          <p className="mt-1.5 text-caption text-ink-3">{SUGGESTION_ORIGIN}, pelo que a turma estuda.</p>
        </>
      )}
      {!suggestion && best && hasDisciplines && (
        <p className="mt-1 text-small text-ink-2">
          {best.noVerdict
            ? best.aboveLevel
              ? 'A demanda pede mais do que a altura do curso das suas turmas. Ainda não há competências para comparar.'
              : 'Sem elas não dá para dizer se combina com as suas turmas. Leia o problema para decidir.'
            : best.aboveLevel && !best.fits
            ? `A turma cobre ${best.covered.length} de ${demand.skills.length} competências, mas a demanda pede mais do que a altura do curso dela.`
            : `Cobre ${best.covered.length} de ${demand.skills.length} competências pedidas.`}
        </p>
      )}
      <Button variant="primary" size="lg" fullWidth className="mt-5" disabled={!windowOpen} onClick={onPropose}>
        Propor para uma turma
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
          ? 'Você escolhe a turma e as equipes. A organização aceita ou recusa.'
          : `O prazo das suas turmas de ${calendar.id} para propor demandas terminou em ${formatShortDate(closedSince)}.`}
      </Fine>
      {watchError}
    </Panel>
  );
};
