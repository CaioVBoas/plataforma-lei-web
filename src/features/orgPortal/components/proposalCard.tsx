import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { CheckIcon, CloseIcon } from '@/components/ui/icons';
import { ReasonField } from '@/components/ui/reasonField';
import { formatShortDate } from '@/domain/calendar';
import { slotAdvice } from '@/domain/classLimit';
import { paths } from '@/routes/paths';
import { pluralize } from '@/utils/format';
import type { OrgProposalSummary } from '../types';
import { useAcceptProposal, useOrgDemands, useRefuseProposal } from '../useOrgPortal';

/** Só há aviso quando o número de lugares pesa na escolha. */
const slotWarning = (free: number | undefined, waiting: number) => {
  const advice = slotAdvice(free, waiting);
  if (advice === 'none') return 'Vocês estão sem lugar livre. Um lugar volta quando um projeto termina ou uma turma desiste.';
  if (advice === 'last') return 'É o último lugar de vocês. Aceitando, as demandas saem do cardápio até um lugar voltar.';
  if (advice === 'short') return `Há ${waiting} turmas esperando e só ${free} lugares. Escolham quais aceitar.`;
  return undefined;
};

const AcceptDialog = ({ proposal, warning, onClose }: { proposal: OrgProposalSummary; warning?: string; onClose: () => void }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const accept = useAcceptProposal();

  return (
    <ConfirmDialog
      tone="action"
      icon={<CheckIcon size={26} />}
      title="Aceitar esta turma?"
      description={`Esta turma passa a ocupar um lugar de vocês até o projeto terminar. ${proposal.teacherName} passa a ver o contato de vocês, e vocês o contato do docente. Até o registro na UFPE, ainda dá para desistir.`}
      confirmLabel="Sim, aceitar"
      confirmIcon={<CheckIcon size={20} />}
      cancelLabel="Ainda não"
      pending={accept.isPending}
      pendingLabel="Aceitando"
      error={accept.error?.message}
      onConfirm={() =>
        accept.mutate(proposal.id, {
          onSuccess: () => {
            toast.show('Turma aceita. O contato do docente está aqui.');
            navigate(paths.orgProject(proposal.id));
          },
        })
      }
      onClose={onClose}
    >
      {warning && <p className="text-body font-semibold text-caution">{warning}</p>}
    </ConfirmDialog>
  );
};

const RefuseDialog = ({ proposal, onClose }: { proposal: OrgProposalSummary; onClose: () => void }) => {
  const toast = useToast();
  const refuse = useRefuseProposal();
  const [reason, setReason] = useState('');

  return (
    <ConfirmDialog
      icon={<CloseIcon size={26} />}
      title="Recusar esta turma?"
      description={`${proposal.teacherName} vê a recusa na plataforma, e esta turma não pode pedir esta demanda de novo. Outras turmas podem.`}
      confirmLabel="Sim, recusar"
      confirmIcon={<CloseIcon size={20} />}
      cancelLabel="Ainda não"
      pending={refuse.isPending}
      pendingLabel="Recusando"
      error={refuse.error?.message}
      onConfirm={() =>
        refuse.mutate(
          { id: proposal.id, reason },
          {
            onSuccess: () => {
              toast.show('Turma recusada.');
              onClose();
            },
          },
        )
      }
      onClose={onClose}
    >
      <ReasonField value={reason} onChange={setReason} reader="O docente" />
    </ConfirmDialog>
  );
};

/** Uma turma que quer trabalhar na demanda, com o que o docente escreveu e as duas respostas possíveis. */
export const ProposalCard = ({ proposal, demandTitle }: { proposal: OrgProposalSummary; demandTitle: string }) => {
  const [answering, setAnswering] = useState<'accept' | 'refuse'>();
  const close = () => setAnswering(undefined);
  const { data: demands = [] } = useOrgDemands();
  const waiting = demands.reduce((total, demand) => total + demand.proposals.length, 0);
  const warning = slotWarning(proposal.slotsLeft, waiting);

  return (
    <article className="flex h-full min-w-0 flex-col rounded-lg border border-line bg-surface p-6">
      <p className="text-small font-semibold text-accent">Esperando a resposta de vocês</p>
      <h3 className="mt-2 text-h4 font-semibold text-ink">
        {proposal.disciplineName}, com {proposal.teacherName}
      </h3>
      <p className="mt-1 text-small text-ink-2">{demandTitle}</p>
      <p className="mt-1 text-small text-ink-2">
        {proposal.semester} · {pluralize(proposal.teams, 'equipe', 'equipes')} · pedido em {formatShortDate(proposal.createdAt)}
      </p>
      {proposal.message && <blockquote className="mt-4 border-l-2 border-accent pl-4 text-body text-ink">{proposal.message}</blockquote>}
      {warning && <p className="mt-4 text-small font-semibold text-caution">{warning}</p>}
      <div className="mt-auto grid grid-cols-1 gap-3 pt-5 sm:grid-cols-2">
        <Button variant="secondary" size="xl" fullWidth onClick={() => setAnswering('refuse')}>
          <CloseIcon size={20} />
          Recusar
        </Button>
        <Button variant="primary" size="xl" fullWidth disabled={proposal.slotsLeft === 0} onClick={() => setAnswering('accept')}>
          <CheckIcon size={20} />
          Aceitar turma
        </Button>
      </div>
      {answering === 'accept' && <AcceptDialog proposal={proposal} warning={warning} onClose={close} />}
      {answering === 'refuse' && <RefuseDialog proposal={proposal} onClose={close} />}
    </article>
  );
};
