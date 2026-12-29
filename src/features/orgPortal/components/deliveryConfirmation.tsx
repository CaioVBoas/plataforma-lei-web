import { useId, useState } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { Field, Textarea } from '@/components/ui/formControls';
import { CheckIcon } from '@/components/ui/icons';
import { formatShortDate } from '@/domain/calendar';
import { canConfirmDelivery, DELIVERY_COMMENT_LIMIT } from '@/domain/projectLifecycle';
import type { OrgProjectDetail } from '../types';
import { useConfirmDelivery } from '../useOrgPortal';

const ConfirmDeliveryDialog = ({ projectId, onClose }: { projectId: string; onClose: () => void }) => {
  const id = useId();
  const toast = useToast();
  const confirm = useConfirmDelivery();
  const [comment, setComment] = useState('');

  return (
    <ConfirmDialog
      tone="action"
      icon={<CheckIcon size={26} />}
      title="Confirmar que receberam?"
      description="Vocês dizem que a turma entregou o que está descrito. Só dá para confirmar uma vez."
      confirmLabel="Sim, recebemos"
      confirmIcon={<CheckIcon size={20} />}
      cancelLabel="Ainda não"
      pending={confirm.isPending}
      pendingLabel="Confirmando"
      error={confirm.error?.message}
      onConfirm={() =>
        confirm.mutate(
          { id: projectId, comment },
          {
            onSuccess: () => {
              toast.show('Entrega confirmada. Obrigado!');
              onClose();
            },
          },
        )
      }
      onClose={onClose}
    >
      <Field label="Querem deixar um recado? Não é obrigatório" htmlFor={id} hint="Só o docente desta turma lê.">
        <Textarea id={id} rows={3} maxLength={DELIVERY_COMMENT_LIMIT} value={comment} onChange={(event) => setComment(event.target.value)} />
      </Field>
    </ConfirmDialog>
  );
};

/** Depois do encerramento, a organização diz que recebeu. É opcional e não trava nada. */
export const DeliveryConfirmation = ({ project }: { project: OrgProjectDetail }) => {
  const [confirming, setConfirming] = useState(false);

  if (project.deliveryConfirmedAt) {
    return (
      <div className="mt-4 border-t border-line pt-4">
        <p className="flex items-center gap-2 text-body font-semibold text-ink">
          <CheckIcon size={20} />
          Vocês confirmaram a entrega em {formatShortDate(project.deliveryConfirmedAt)}.
        </p>
        {project.deliveryComment && <p className="mt-1 text-small break-words whitespace-pre-line text-ink-2">Recado ao docente: {project.deliveryComment}</p>}
      </div>
    );
  }
  if (!canConfirmDelivery(project)) return null;

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="text-body font-semibold text-accent">Vocês receberam o resultado?</p>
      <p className="mt-1 text-small text-ink-2">Se sim, confirmem. Se ainda falta alguma coisa, escrevam ao docente antes.</p>
      <Button variant="primary" size="xl" className="mt-3" onClick={() => setConfirming(true)}>
        <CheckIcon size={20} />
        Confirmar que recebemos
      </Button>
      {confirming && <ConfirmDeliveryDialog projectId={project.id} onClose={() => setConfirming(false)} />}
    </div>
  );
};
