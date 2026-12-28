import { useState, type FormEvent } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/formControls';
import { SendIcon } from '@/components/ui/icons';
import { WarningNote } from '@/components/ui/warningNote';
import { SUBMISSION_LIMITS } from '@/domain/submission';
import type { SubmissionReview } from '@/domain/types';
import { readCopy, removeCopy, writeCopy } from '@/lib/typedCopy';
import { cn } from '@/utils/cn';
import { useAnswerTriage, useOrgAccount } from '../useOrgPortal';
import { AiNotice } from './aiNotice';
import { ConsentBox } from './consentBox';

/** A pergunta que falta para publicar, com a resposta logo embaixo. Enviar já manda a demanda de volta para a análise. */
export const TriageQuestion = ({ demandId, review }: { demandId: string; review: SubmissionReview }) => {
  const toast = useToast();
  const copyKey = `answer:${demandId}`;
  const owner = useOrgAccount().data?.organizationId ?? '';
  const [answer, setAnswer] = useState(() => readCopy<string>(copyKey, owner) ?? '');
  const [attempted, setAttempted] = useState(false);
  const [consent, setConsent] = useState(false);
  const send = useAnswerTriage(() => {
    removeCopy(copyKey);
    toast.show('Resposta enviada. A demanda voltou para a análise.');
  });
  const limit = SUBMISSION_LIMITS.answer;
  const problem =
    answer.trim().length > limit ? `Passou do limite de ${limit} caracteres. Apague um pouco do texto.` : attempted && !answer.trim() ? 'Escreva a resposta.' : undefined;

  // Quem sai para mexer no texto e volta encontra a resposta que estava escrevendo.
  const type = (text: string) => {
    setAnswer(text);
    if (text) writeCopy(copyKey, owner, text);
    else removeCopy(copyKey);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!answer.trim() || answer.trim().length > limit || !consent) return;
    send.mutate({ demandId, answer, consent });
  };

  return (
    <WarningNote title="Falta uma informação para publicar" className="mb-8">
      <p className="text-h4 text-ink">{review.note}</p>
      <form onSubmit={submit} noValidate className="mt-4">
        <Field label="Sua resposta" htmlFor="resposta-analise" error={problem ?? send.error?.message}>
          <Textarea
            id="resposta-analise"
            rows={3}
            value={answer}
            disabled={send.isPending}
            aria-invalid={Boolean(problem)}
            aria-describedby="resposta-analise-desc"
            onChange={(event) => type(event.target.value)}
          />
        </Field>
        {answer.length > limit * 0.8 && (
          <p className={cn('mt-1 text-right text-small tabular-nums', answer.length > limit ? 'text-critical' : 'text-ink-3')}>
            {answer.length}/{limit}
          </p>
        )}
        <div className="mt-4">
          <ConsentBox checked={consent} onChange={setConsent} error={attempted && !consent ? 'Marque a caixa para enviar.' : undefined} />
        </div>
        <Button type="submit" variant="primary" size="xl" className="mt-4 w-full sm:w-auto" disabled={send.isPending}>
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
