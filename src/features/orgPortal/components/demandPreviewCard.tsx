import { Monogram } from '@/components/ui/monogram';
import { Tag } from '@/components/ui/tag';
import type { Demand } from '@/domain/types';
import { CONSTRAINT_COPY } from '@/features/demands/utils/demandPresentation';
import { pluralize } from '@/utils/format';

/**
 * O cartão como o docente vê no cardápio. Qual turma combina é calculado para
 * cada docente e não aparece aqui.
 */
export const DemandPreviewCard = ({ demand, organization }: { demand: Demand; organization: { name: string; logo?: string } }) => {
  const facts = [
    demand.skills.length > 0 ? pluralize(demand.skills.length, 'competência', 'competências') : 'Sem competências indicadas',
    ...demand.constraints.map((constraint) => CONSTRAINT_COPY[constraint].label),
  ];

  return (
    <div aria-label="Prévia do cartão no cardápio" className="flex min-w-0 flex-col rounded-lg border border-line bg-surface p-6">
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Monogram name={organization.name} logo={organization.logo} size="sm" />
          <p className="truncate text-small font-semibold text-ink-2">{organization.name}</p>
        </div>
        <Tag tone="accent">Nova</Tag>
      </div>

      <p className="mt-3 text-h4 font-semibold break-words text-ink">{demand.title}</p>
      <p className="mt-1.5 line-clamp-3 text-small break-words text-ink-2">{demand.problem}</p>

      <div className="mt-5 border-t border-line pt-4">
        <p className="text-small text-ink-3">A turma que combina aparece para cada docente</p>
        <p className="mt-1 text-small text-ink-3">{facts.join(' · ')}</p>
      </div>
    </div>
  );
};
