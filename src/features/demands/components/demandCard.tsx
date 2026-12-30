import { Link } from 'react-router-dom';
import { CoverageMeter } from '@/components/ui/coverageMeter';
import { Monogram } from '@/components/ui/monogram';
import { Tag } from '@/components/ui/tag';
import type { DisciplineMatch } from '@/domain/matching';
import type { Demand, IsoDate } from '@/domain/types';
import { paths } from '@/routes/paths';
import { useActiveInvitation } from '../useActiveInvitation';
import { cn } from '@/utils/cn';
import { CONSTRAINT_COPY, isNew, matchTag, MY_PROPOSAL_TAG, NO_SKILLS_LABEL, SCOPE_COPY, SUGGESTION_ORIGIN } from '../utils/demandPresentation';

interface DemandCardProps {
  demand: Demand;
  best: DisciplineMatch | undefined;
  today: IsoDate;
}

/**
 * Um prato do cardápio: quem pede, o problema e as duas perguntas que decidem.
 * "Combina?" vira um medidor com a turma que mais cobre; "cabe?" e o que pesa
 * na rotina viram uma linha de texto. Só o estado da demanda é tag. As
 * competências uma a uma ficam no detalhe, onde há espaço para explicá-las.
 */
export const DemandCard = ({ demand, best, today }: DemandCardProps) => {
  const invitation = useActiveInvitation(demand);
  const scope = SCOPE_COPY[demand.scopeFit];
  const match = matchTag(demand, best);
  const hasSkills = demand.skills.length > 0;
  // Sem competências não há o que contar. Se o título da linha fala da altura do curso, o aviso vem aqui.
  // Com sugestão automática, a contagem sai do cartão para não haver dois vereditos.
  const suggested = Boolean(best?.suggestion && !best.aboveLevel);
  const uncounted = !hasSkills || Boolean(best?.noVerdict);
  const counted = uncounted ? (match.label === NO_SKILLS_LABEL ? undefined : NO_SKILLS_LABEL) : best && `${best.covered.length} de ${demand.skills.length} competências`;
  // A etiqueta "Indicação automática" já diz a origem.
  const coverage = suggested ? (invitation?.automatic ? undefined : SUGGESTION_ORIGIN) : counted;
  const facts = [scope.label, ...demand.constraints.map((constraint) => CONSTRAINT_COPY[constraint].label)];

  return (
    <Link
      to={paths.demand(demand.id)}
      className="group flex h-full min-w-0 flex-col rounded-lg border border-line bg-surface p-5 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
    >
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Monogram name={demand.organization.name} logo={demand.organization.logo} size="sm" />
          <p className="truncate text-small font-semibold text-ink-2">{demand.organization.name}</p>
        </div>
        {demand.myProposal ? (
          <Tag tone={demand.myProposal.stage === 'refused' || demand.myProposal.stage === 'withdrawn' ? 'neutral' : 'positive'}>
            {MY_PROPOSAL_TAG[demand.myProposal.stage]}
          </Tag>
        ) : invitation ? (
          <Tag tone="accent">{invitation.automatic ? 'Indicação automática' : 'Indicada para você'}</Tag>
        ) : (
          isNew(demand, today) && <Tag tone="accent">Nova</Tag>
        )}
      </div>

      <p className="mt-3 text-h4 font-semibold text-ink group-hover:text-accent">{demand.title}</p>
      <p className="mt-1.5 line-clamp-2 flex-1 text-small text-ink-2">{demand.problem}</p>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className={cn('min-w-0 text-small', suggested ? 'line-clamp-2' : 'truncate', match.tone === 'accent' ? 'font-medium text-ink' : 'text-ink-3')}>{match.label}</p>
          {best && !uncounted && !suggested && <CoverageMeter covered={best.covered.length} total={demand.skills.length} fits={best.fits} />}
        </div>
        <p className="mt-1 truncate text-small text-ink-3">
          {coverage && `${coverage} · `}
          <span className={scope.tone === 'caution' ? 'text-caution' : undefined}>{facts[0]}</span>
          {facts.length > 1 && ` · ${facts.slice(1).join(' · ')}`}
        </p>
      </div>
    </Link>
  );
};
