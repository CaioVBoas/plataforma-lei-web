import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { CheckIcon } from '@/components/ui/icons';
import { pluralize } from '@/utils/format';

interface ClassLimitConfirmDialogProps {
  limit: number;
  pending?: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** A confirmação do limite de turmas, igual no cadastro e no primeiro acesso de quem já tinha conta. O número não muda depois. */
export const ClassLimitConfirmDialog = ({ limit, pending, error, onConfirm, onClose }: ClassLimitConfirmDialogProps) => (
  <ConfirmDialog
    tone="action"
    icon={<CheckIcon size={24} />}
    title={`Confirmar ${pluralize(limit, 'turma', 'turmas')} ao mesmo tempo?`}
    description="Depois de confirmar, esse número não pode ser mudado."
    cancelLabel="Não, corrigir"
    confirmLabel="Sim, confirmar"
    confirmIcon={<CheckIcon size={20} />}
    pending={pending}
    pendingLabel="Salvando"
    error={error}
    onConfirm={onConfirm}
    onClose={onClose}
  />
);
