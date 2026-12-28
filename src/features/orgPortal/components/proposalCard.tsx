import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { CheckIcon, CloseIcon } from '@/components/ui/icons';
import { ReasonField } from '@/components/ui/reasonField';
import { formatShortDate } from '@/domain/calendar';
import { paths } from '@/routes/paths';
import { pluralize } from '@/utils/format';
import type { OrgProposalSummary } from '../types';
import { useAcceptProposal, useRefuseProposal } from '../useOrgPortal';

const AcceptDialog = ({ proposal, onClose }: { proposal: OrgProposalSummary; onClose: () => void }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const accept = useAcceptProposal();

  return (
    <ConfirmDialog
      tone="action"
      icon={<CheckIcon size={26} />}
      title="Aceitar esta turma?"
      description={`${proposal.teacherName} passa a ver o contato de vocês, e vocês o contato do docente. Depois vocês combinam o trabalho. Até o registro na UFPE, ainda dá para desistir.`}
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
    />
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
      <div className="mt-auto grid grid-cols-1 gap-3 pt-5 sm:grid-cols-2">
        <Button variant="secondary" size="xl" fullWidth onClick={() => setAnswering('refuse')}>
          <CloseIcon size={20} />
          Recusar
        </Button>
        <Button variant="primary" size="xl" fullWidth onClick={() => setAnswering('accept')}>
          <CheckIcon size={20} />
          Aceitar turma
        </Button>
      </div>
      {answering === 'accept' && <AcceptDialog proposal={proposal} onClose={close} />}
      {answering === 'refuse' && <RefuseDialog proposal={proposal} onClose={close} />}
    </article>
  );
};
