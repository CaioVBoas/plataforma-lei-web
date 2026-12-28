import { useState } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { UndoIcon } from '@/components/ui/icons';
import { ReasonField } from '@/components/ui/reasonField';
import { hasLeft } from '@/domain/deletedAccount';
import type { Project } from '@/domain/types';
import { useWithdrawProject } from '../useProjectWorkspace';

/** O docente desiste da proposta, antes ou depois do aceite. O registro fica, como desistência. */
export const WithdrawModal = ({ project, onClose }: { project: Project; onClose: () => void }) => {
  const toast = useToast();
  const withdraw = useWithdrawProject();
  const [reason, setReason] = useState('');
  const { name } = project.organization;
  const organizationLeft = hasLeft(project.contact.focalName);

  return (
    <ConfirmDialog
      icon={<UndoIcon size={26} />}
      title="Desistir desta proposta?"
      description={
        organizationLeft
          ? `${name} saiu da plataforma, então ninguém é avisado e a demanda não volta para o cardápio. Não dá para voltar atrás.`
          : project.stage === 'sent'
          ? `${name} deixa de esperar para responder. Você pode propor de novo depois.`
          : `Vocês deixam de trabalhar juntos nesta demanda e a turma sai do portal de ${name}. Não dá para voltar atrás.`
      }
      confirmLabel="Sim, desistir"
      confirmIcon={<UndoIcon size={20} />}
      cancelLabel="Não, continuar"
      pending={withdraw.isPending}
      pendingLabel="Desistindo"
      error={withdraw.error?.message}
      onConfirm={() =>
        withdraw.mutate(
          { id: project.id, reason },
          {
            onSuccess: () => {
              toast.show('Você desistiu da proposta.');
              onClose();
            },
          },
        )
      }
      onClose={onClose}
    >
      <ReasonField value={reason} onChange={setReason} />
    </ConfirmDialog>
  );
};
