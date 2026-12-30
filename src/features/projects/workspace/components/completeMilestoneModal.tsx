import { useId, useState, type FormEvent } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/formControls';
import { Modal } from '@/components/ui/modal';
import { WarningNote } from '@/components/ui/warningNote';
import type { Milestone, OutcomeAdoption, Project } from '@/domain/types';
import { cn } from '@/utils/cn';
import { useCompleteMilestone, useOpenRequests } from '../useProjectWorkspace';
import { ADOPTION_COPY, MILESTONE_COPY } from '../../shared/utils/projectPresentation';
import { DialogActions } from '@/components/ui/confirmDialog';
import { CheckIcon, CloseIcon } from '@/components/ui/icons';

/** O que cada etapa pergunta além da data. O plano não passa por aqui: é confirmado na aba Plano. */
const NOTE_PROMPT: Partial<Record<Milestone['id'], { label: string; placeholder: string }>> = {
  kickoff: { label: 'O que ficou combinado, opcional', placeholder: 'Escopo, dia das reuniões, regras de sigilo' },
  midterm: { label: 'Como a organização recebeu, opcional', placeholder: 'O que funcionou e o que precisa mudar' },
  final: { label: 'Como a organização recebeu, opcional', placeholder: 'O que foi entregue e em que estado' },
};

const ADOPTION_OPTIONS: OutcomeAdoption[] = ['in-use', 'partial', 'not-used'];

interface CompleteMilestoneModalProps {
  project: Project;
  milestone: Milestone;
  onClose: () => void;
}

export const CompleteMilestoneModal = ({ project, milestone, onClose }: CompleteMilestoneModalProps) => {
  const toast = useToast();
  const complete = useCompleteMilestone();
  const formId = useId();
  const openRequests = useOpenRequests(project);
  const [note, setNote] = useState('');
  const [sigaaCode, setSigaaCode] = useState('');
  const [summary, setSummary] = useState('');
  const [adoption, setAdoption] = useState<OutcomeAdoption>('in-use');

  const copy = MILESTONE_COPY[milestone.id];
  const notePrompt = NOTE_PROMPT[milestone.id];
  const isClosing = milestone.id === 'closing';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    complete.mutate(
      {
        projectId: project.id,
        milestoneId: milestone.id,
        note,
        sigaaCode: milestone.id === 'sigaa' ? sigaaCode : undefined,
        outcome: isClosing ? { summary, adoption } : undefined,
      },
      {
        onSuccess: () => {
          toast.show(copy.doneMessage);
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      title={copy.title}
      description={copy.description}
      onClose={onClose}
      footer={
        <DialogActions>
          <Button variant="secondary" size="xl" fullWidth onClick={onClose}>
            <CloseIcon size={20} />
            Cancelar
          </Button>
          <Button variant="primary" size="xl" fullWidth type="submit" form={formId} disabled={complete.isPending || (isClosing && !summary.trim()) || (milestone.id === 'sigaa' && !sigaaCode.trim())}>
            <CheckIcon size={20} />
            {isClosing ? 'Encerrar projeto' : 'Registrar'}
          </Button>
        </DialogActions>
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-5">
        {milestone.id === 'sigaa' && (
          <p className="text-small text-ink-2">
            Ao registrar aqui, a proposta vira projeto: o plano e o combinado travam e nem você nem a organização conseguem mais desistir pela plataforma.
          </p>
        )}

        {milestone.id === 'sigaa' && openRequests > 0 && (
          <WarningNote title={openRequests === 1 ? 'Há um pedido de ajuste sem resolver' : `Há ${openRequests} pedidos de ajuste sem resolver`}>
            Você pode registrar mesmo assim, mas depois o combinado não muda mais. Veja os pedidos na aba Combinado.
          </WarningNote>
        )}

        {milestone.id === 'sigaa' && (
          <Field label="Código do registro" htmlFor={`${formId}-code`} hint="A plataforma não acessa o SIGAA. Ela só guarda o que você informar.">
            <div className="w-60">
              <Input id={`${formId}-code`} required value={sigaaCode} onChange={(event) => setSigaaCode(event.target.value)} placeholder="PJ-2026-0000" />
            </div>
          </Field>
        )}

        {notePrompt && (
          <Field label={notePrompt.label} htmlFor={`${formId}-note`}>
            <Textarea id={`${formId}-note`} rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder={notePrompt.placeholder} />
          </Field>
        )}

        {isClosing && (
          <>
            <Field label="O que ficou com a organização" htmlFor={`${formId}-summary`} hint="Duas linhas bastam. O próximo docente vai ler isto antes de começar.">
              <Textarea
                id={`${formId}-summary`}
                rows={3}
                required
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                placeholder="Ex.: Painel de estoque em uso pela equipe de logística desde novembro."
              />
            </Field>
            <fieldset>
              <legend className="mb-2 text-small font-medium text-ink-2">A organização usa a entrega?</legend>
              <div className="flex flex-col gap-1">
                {ADOPTION_OPTIONS.map((option) => (
                  <label
                    key={option}
                    className={cn('flex h-10 cursor-pointer items-center gap-3 rounded-md px-3 text-small', adoption === option ? 'bg-accent-soft' : 'hover:bg-canvas')}
                  >
                    <input type="radio" name={`${formId}-adoption`} checked={adoption === option} onChange={() => setAdoption(option)} className="accent-accent" />
                    {ADOPTION_COPY[option]}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {complete.isError && (
          <p role="alert" className="text-small text-critical">
            {complete.error.message}
          </p>
        )}
      </form>
    </Modal>
  );
};
