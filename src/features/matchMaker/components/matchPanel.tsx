import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { CoverageMeter } from '@/components/ui/coverageMeter';
import { ArrowRightIcon } from '@/components/ui/icons';
import { Monogram } from '@/components/ui/monogram';
import { Tag } from '@/components/ui/tag';
import { WarningNote } from '@/components/ui/warningNote';
import { formatShortDate, isLinkWindowOpen } from '@/domain/calendar';
import { needsConfirmation, type DemandMatch } from '@/domain/matching';
import { proposalBlock } from '@/domain/projectLifecycle';
import type { SemesterCalendar } from '@/domain/types';
import { SkillChecklist } from '@/features/demands/components/skillsCoverage';
import { CONSTRAINT_COPY, NO_SKILLS_LABEL, SCOPE_COPY, STRENGTH_COPY, SUGGESTION_ORIGIN } from '@/features/demands/utils/demandPresentation';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { useProjects } from '@/features/projects/shared/hooks/useProjects';
import { LEVEL_COPY } from '@/features/disciplines/utils/disciplinePresentation';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { joinWithAnd } from '@/utils/format';

const Fine = ({ children }: { children: ReactNode }) => <p className="mt-3 text-small text-ink-3">{children}</p>;

interface MatchPanelProps {
  item: DemandMatch;
  discipline: DisciplineWithUsage;
  calendar: SemesterCalendar;
  onPropose: () => void;
}

/**
 * A coluna da decisão do Match Maker: por que a demanda combina com a turma e
 * a única ação do momento, propor para a turma.
 */
export const MatchPanel = ({ item, discipline, calendar, onPropose }: MatchPanelProps) => {
  const { demand, match } = item;
  const scope = SCOPE_COPY[demand.scopeFit];
  const windowOpen = isLinkWindowOpen(discipline, calendar.today);
  const { data: projects = [] } = useProjects();
  const block = proposalBlock(projects, demand.id, discipline.id);
  const canTake = windowOpen && !match.aboveLevel && !block;

  // Explica por que "Propor" está desligado, na ordem em que o docente consegue resolver.
  const blockedReason = block === 'open'
    ? `${discipline.name} já propôs esta demanda. A resposta aparece em Projetos.`
    : block === 'refused'
      ? `A organização já recusou ${discipline.name} nesta demanda.`
      : !windowOpen
    ? discipline.dates
      ? `O prazo de ${discipline.name} para propor demandas terminou em ${formatShortDate(discipline.dates.linkDeadline)}.`
      : `Faltam as datas de ${discipline.name}. Informe na página da turma.`
    : match.aboveLevel
      ? `Esta demanda pede mais do que a altura do curso de ${discipline.name}, que está no ${LEVEL_COPY[discipline.level].label.toLowerCase()}.`
      : undefined;

  return (
    // A chave na demanda reinicia a entrada ao trocar de sugestão: o clique ganha resposta visível.
    <div key={demand.id} className="animate-rise-in rounded-lg border border-line bg-surface p-5">
      <Tag tone="positive">No cardápio</Tag>

      <div className="mt-3 flex items-center gap-2.5">
        <Monogram name={demand.organization.name} logo={demand.organization.logo} size="sm" />
        <p className="min-w-0 truncate text-small font-semibold text-ink-2">{demand.organization.name}</p>
      </div>
      <h3 className="mt-2.5 text-h4">{demand.title}</h3>
      <p className="mt-1.5 text-small text-ink-2">{demand.problem}</p>

      <div className="mt-5 border-t border-line pt-4">
        {match.suggestion ? (
          <>
            <p className="text-small font-medium text-ink">
              {STRENGTH_COPY[match.suggestion.strength]} com {discipline.name}
            </p>
            <p className="mt-1 text-small text-ink-2">{match.suggestion.reason}</p>
            <p className="mt-1.5 text-caption text-ink-3">{SUGGESTION_ORIGIN}, pelo que a turma estuda.</p>
            {demand.skills.length > 0 && (
              <>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="text-small font-medium text-ink">Competências pedidas</p>
                  <CoverageMeter covered={match.covered.length} total={demand.skills.length} fits={match.countedFits} />
                </div>
                <SkillChecklist skills={demand.skills} covered={new Set(match.covered)} className="mt-3" />
              </>
            )}
          </>
        ) : match.noVerdict ? (
          <>
            <p className="text-small font-medium text-ink">{NO_SKILLS_LABEL}</p>
            <p className="mt-1 text-small text-ink-2">Sem elas não dá para dizer se combina com {discipline.name}.</p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-small font-medium text-ink">Por que combina com {discipline.name}</p>
              <CoverageMeter covered={match.covered.length} total={demand.skills.length} fits={match.fits} />
            </div>
            <SkillChecklist skills={demand.skills} covered={new Set(match.covered)} className="mt-3" />
          </>
        )}
        <p className="mt-3 text-small text-ink-3">
          <span className={scope.tone === 'caution' ? 'text-caution' : undefined}>{scope.label}</span>
          {demand.constraints.map((constraint) => ` · ${CONSTRAINT_COPY[constraint].label}`).join('')}
        </p>
      </div>

      {needsConfirmation(match) && !match.aboveLevel && (
        <WarningNote role="status" title="Esta demanda não serve bem para a turma" className="mt-4">
          A turma cobre {match.covered.length} de {demand.skills.length} competências e não trabalha {joinWithAnd(match.missing)}. Dá para propor, mas o resultado com a organização fica por sua conta.
        </WarningNote>
      )}

      <Button variant="primary" size="lg" fullWidth className="mt-5" disabled={!canTake} onClick={onPropose}>
        Propor para {discipline.name}
        <ArrowRightIcon size={16} />
      </Button>
      <Fine>{blockedReason ?? 'Você escolhe as equipes e escreve uma mensagem antes de enviar.'}</Fine>

      <Link to={paths.demand(demand.id)} className={cn(textLinkClassName, 'mt-4 inline-block text-small')}>
        Ver a demanda completa
      </Link>
    </div>
  );
};
