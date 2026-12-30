import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { UndoIcon } from '@/components/ui/icons';
import { ReasonField } from '@/components/ui/reasonField';
import { paths } from '@/routes/paths';
import type { OrgProjectDetail } from '../types';
import { useWithdrawFromProject } from '../useOrgPortal';

/** A organização desiste da turma aceita, enquanto não houver registro na UFPE. */
export const WithdrawProject = ({ project }: { project: OrgProjectDetail }) => {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');
  const navigate = useNavigate();
  const toast = useToast();
  const withdraw = useWithdrawFromProject();

  return (
    <div>
      <Button variant="destructive" size="sm" onClick={() => setConfirming(true)}>
        <UndoIcon size={16} />
        Desistir desta turma
      </Button>
      <p className="mt-1 text-caption text-ink-3">Só dá até o docente registrar o projeto na UFPE.</p>
      {confirming && (
        <ConfirmDialog
          icon={<UndoIcon size={26} />}
          title="Desistir desta turma?"
          description={`${project.teacherName} vê isso na plataforma e vocês deixam de trabalhar juntos nesta demanda. Não dá para voltar atrás.`}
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
                  toast.show('Vocês desistiram desta turma.');
                  navigate(project.hasDemand ? paths.orgDemand(project.demandId) : paths.orgProjects, { replace: true });
                },
              },
            )
          }
          onClose={() => setConfirming(false)}
        >
          <ReasonField value={reason} onChange={setReason} reader="O docente" />
        </ConfirmDialog>
      )}
    </div>
  );
};
