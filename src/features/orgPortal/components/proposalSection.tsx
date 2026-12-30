import type { OrgProposalSummary } from '../types';
import { ProposalCard } from './proposalCard';

interface ProposalSectionProps {
  items: { proposal: OrgProposalSummary; demandTitle: string }[];
  className?: string;
}

/** As propostas sem resposta, com âncora para o botão que leva até elas. */
export const ProposalSection = ({ items, className }: ProposalSectionProps) => (
  <section id="propostas" aria-labelledby="propostas-titulo" className={className}>
    <h2 id="propostas-titulo" className="mb-1 text-h3 text-ink">
      Turmas esperando resposta
    </h2>
    <p className="mb-4 text-small text-ink-2">Cada uma quer trabalhar no problema de vocês. Aceitem ou recusem, uma por uma.</p>
    <ul className="flex flex-col gap-5">
      {items.map(({ proposal, demandTitle }) => (
        <li key={proposal.id}>
          <ProposalCard proposal={proposal} demandTitle={demandTitle} />
        </li>
      ))}
    </ul>
  </section>
);
