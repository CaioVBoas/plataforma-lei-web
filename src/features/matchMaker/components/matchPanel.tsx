import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { CoverageMeter } from '@/components/ui/coverageMeter';
import { ArrowRightIcon } from '@/components/ui/icons';
import { Monogram } from '@/components/ui/monogram';
import { Tag } from '@/components/ui/tag';
import { WarningNote } from '@/components/ui/warningNote';
import { formatShortDate, isLinkWindowOpen } from '@/domain/calendar';
import { freeSlots } from '@/domain/disciplineRules';
import type { DemandMatch } from '@/domain/matching';
import type { Project, SemesterCalendar } from '@/domain/types';
import { AdoptDemandModal } from '@/features/demands/components/adoptDemandModal';
import { SkillChecklist } from '@/features/demands/components/skillsCoverage';
import { CONSTRAINT_COPY, SCOPE_COPY } from '@/features/demands/utils/demandPresentation';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { LEVEL_COPY } from '@/features/disciplines/utils/disciplinePresentation';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { joinWithAnd } from '@/utils/format';

const Fine = ({ children }: { children: ReactNode }) => <p className="mt-3 text-small text-ink-3">{children}</p>;

interface MatchPanelProps {
  item: DemandMatch;
  discipline: DisciplineWithUsage;
  /** Todas as turmas do semestre, para a janela de levar poder trocar de turma. */
  disciplines: DisciplineWithUsage[];
  calendar: SemesterCalendar;
  onAdopted: (project: Project, demandTitle: string) => void;
}

/**
 * A coluna da decisão do Match Maker: por que a demanda combina com a turma e
 * a única ação do momento, levar para a turma, pela mesma janela do cardápio.
 */
export const MatchPanel = ({ item, discipline, disciplines, calendar, onAdopted }: MatchPanelProps) => {
  const { demand, match } = item;
  const [adopting, setAdopting] = useState(false);

  const scope = SCOPE_COPY[demand.scopeFit];
  const windowOpen = isLinkWindowOpen(calendar);
  const hasSlot = freeSlots(discipline) > 0;
  const canTake = windowOpen && hasSlot && !match.aboveLevel;

  // Explica por que "Levar" está desligado, na ordem em que o docente consegue resolver.
  const blockedReason = !windowOpen
    ? `O prazo de ${calendar.id} para levar demandas terminou em ${formatShortDate(calendar.linkDeadline)}.`
    : match.aboveLevel
      ? `Esta demanda pede mais do que a altura do curso de ${discipline.name}, que está no ${LEVEL_COPY[discipline.level].label.toLowerCase()}.`
      : !hasSlot
        ? `${discipline.name} está sem vaga de projeto. Libere uma vaga na disciplina para levar.`
        : undefined;

  return (
    // A chave na demanda reinicia a entrada ao trocar de sugestão: o clique ganha resposta visível.
    <div key={demand.id} className="animate-rise-in rounded-lg border border-line bg-surface p-5">
      <Tag tone="positive">Livre no cardápio</Tag>

      <div className="mt-3 flex items-center gap-2.5">
        <Monogram name={demand.organization.name} logo={demand.organization.logo} size="sm" />
        <p className="min-w-0 truncate text-small font-semibold text-ink-2">{demand.organization.name}</p>
      </div>
      <h3 className="mt-2.5 text-h4">{demand.title}</h3>
      <p className="mt-1.5 text-small text-ink-2">{demand.problem}</p>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-small font-medium text-ink">Por que combina com {discipline.name}</p>
          <CoverageMeter covered={match.covered.length} total={demand.skills.length} fits={match.fits} />
        </div>
        <SkillChecklist skills={demand.skills} covered={new Set(match.covered)} className="mt-3" />
        <p className="mt-3 text-small text-ink-3">
          <span className={scope.tone === 'caution' ? 'text-caution' : undefined}>{scope.label}</span>
          {demand.constraints.map((constraint) => ` · ${CONSTRAINT_COPY[constraint].label}`).join('')}
        </p>
      </div>

      {!match.fits && !match.aboveLevel && (
        <WarningNote role="status" title="Esta demanda não serve bem para a turma" className="mt-4">
          A turma cobre {match.covered.length} de {demand.skills.length} competências e não trabalha {joinWithAnd(match.missing)}. Dá para levar, mas o resultado com a organização fica por sua conta.
        </WarningNote>
      )}

      <Button variant="primary" size="lg" fullWidth className="mt-5" disabled={!canTake} onClick={() => setAdopting(true)}>
        Levar para {discipline.name}
        <ArrowRightIcon size={16} />
      </Button>
      <Fine>{blockedReason ?? 'Você escolhe as equipes antes de criar o projeto.'}</Fine>

      <Link to={paths.demand(demand.id)} className={cn(textLinkClassName, 'mt-4 inline-block text-small')}>
        Ver a demanda completa
      </Link>

      {adopting && <AdoptDemandModal demand={demand} disciplines={disciplines} calendar={calendar} initialDisciplineId={discipline.id} onAdopted={(project) => onAdopted(project, demand.title)} onClose={() => setAdopting(false)} />}
    </div>
  );
};
