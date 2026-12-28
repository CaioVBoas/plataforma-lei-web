import { useState, type FormEvent } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/formControls';
import { SendIcon } from '@/components/ui/icons';
import { WarningNote } from '@/components/ui/warningNote';
import { SUBMISSION_LIMITS } from '@/domain/submission';
import type { SubmissionReview } from '@/domain/types';
import { useAnswerTriage } from '../useOrgPortal';
import { PERSONAL_DATA_WARNING } from '../utils/orgPresentation';
import { AiNotice } from './aiNotice';

/** A pergunta que falta para publicar, com a resposta logo embaixo. Enviar já manda a demanda de volta para a análise. */
export const TriageQuestion = ({ demandId, review }: { demandId: string; review: SubmissionReview }) => {
  const [answer, setAnswer] = useState('');
  const send = useAnswerTriage();
  const toast = useToast();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send.mutate({ demandId, answer }, { onSuccess: () => toast.show('Resposta enviada. A demanda voltou para a análise.') });
  };

  return (
    <WarningNote title="Falta uma informação para publicar" className="mb-8">
      <p className="text-h4 text-ink">{review.note}</p>
      <form onSubmit={submit} noValidate className="mt-4">
        <Field label="Sua resposta" htmlFor="resposta-analise" hint={`A resposta fica visível para os docentes. ${PERSONAL_DATA_WARNING}`} error={send.error?.message}>
          <Textarea id="resposta-analise" rows={3} maxLength={SUBMISSION_LIMITS.answer} value={answer} onChange={(event) => setAnswer(event.target.value)} />
        </Field>
        <Button type="submit" variant="primary" size="xl" className="mt-4 w-full sm:w-auto" disabled={!answer.trim() || send.isPending}>
          <SendIcon size={20} />
          {send.isPending ? 'Enviando' : 'Enviar resposta'}
        </Button>
      </form>
      <div className="mt-4">
        <AiNotice />
      </div>
    </WarningNote>
  );
};
