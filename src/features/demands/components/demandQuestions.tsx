import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/formControls';
import { SendIcon } from '@/components/ui/icons';
import { formatShortDate } from '@/domain/calendar';
import { askedStamp } from '@/domain/questions';
import type { Demand, DemandQuestion } from '@/domain/types';
import { pluralize } from '@/utils/format';
import { useAskQuestion } from '../useDemands';

const QUESTION_LIMIT = 500;

/**
 * Conversa, não lista: a pergunta do docente em balão branco à esquerda e a
 * resposta da organização em vermelho, recuada à direita, para nunca se confundir com card.
 */
const Exchange = ({ question }: { question: DemandQuestion }) => (
  <li>
    <div className="max-w-[88%]">
      <p className="mb-1 px-1 text-caption text-ink-3">
        {question.mine ? 'Você' : question.teacherName} · {formatShortDate(question.askedAt)}, {question.askedTime}
      </p>
      <p className="rounded-lg rounded-tl-sm border border-line bg-surface px-3.5 py-2.5 text-small text-ink">{question.text}</p>
    </div>
    {question.replies.length > 0 ? (
      // A organização pode responder mais de uma vez: cada resposta é um balão, na ordem em que chegou.
      <ul className="mt-2.5 flex flex-col gap-2">
        {question.replies.map((reply) => (
          <li key={reply.id} className="ml-auto max-w-[88%]">
            <p className="mb-1 px-1 text-right text-caption text-ink-3">
              {reply.by} · {formatShortDate(reply.at)}, {reply.time}
            </p>
            <p className="rounded-lg rounded-tr-sm bg-accent-soft px-3.5 py-2.5 text-small text-ink">{reply.text}</p>
            {/* O original vem primeiro e completo; a versão técnica só acompanha. */}
            {reply.technicalText && (
              <div className="mt-1.5 rounded-lg border border-line bg-surface px-3.5 py-2.5">
                <p className="text-caption font-medium text-ink-3">Em linguagem técnica, escrito por IA. A organização não vê esta versão.</p>
                <p className="mt-1 text-small text-ink-2">{reply.technicalText}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-2 flex items-center gap-1.5 px-1 text-caption text-ink-3">
        <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-ink-3" />
        Aguardando resposta da organização
      </p>
    )}
  </li>
);

/**
 * Perguntar antes de decidir, sem sair da plataforma. A conversa tem altura
 * fixa e rola por dentro, com o campo de escrever sempre embaixo: a página não
 * cresce com o número de mensagens. O histórico fica para o próximo docente.
 */
export const DemandQuestions = ({ demand, isMyProject }: { demand: Demand; isMyProject: boolean }) => {
  const toast = useToast();
  const fieldId = useId();
  const ask = useAskQuestion();
  const [text, setText] = useState('');
  const threadRef = useRef<HTMLDivElement>(null);
  // Da mais antiga para a mais nova, pela data e hora da pergunta.
  const questions = [...demand.questions].sort((a, b) => askedStamp(a).localeCompare(askedStamp(b)));
  const answered = questions.filter((question) => question.replies.length > 0).length;

  // Como num chat, a conversa abre na mensagem mais recente e desce quando chega uma nova.
  useEffect(() => {
    const thread = threadRef.current;
    if (thread) thread.scrollTop = thread.scrollHeight;
  }, [questions.length]);

  // Limpa na hora do envio (quem já escreve a próxima não perde o texto); se falhar, o texto volta.
  const send = () => {
    const sent = text;
    if (!sent.trim() || ask.isPending) return;
    setText('');
    ask.mutate(
      { id: demand.id, text: sent },
      {
        onSuccess: () => toast.show('Pergunta enviada. A organização responde no portal dela e a resposta aparece aqui.'),
        onError: () => setText((current) => current || sent),
      },
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };

  // Enter envia; Shift+Enter quebra a linha.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  };

  return (
    <section aria-label={`Conversa com ${demand.organization.name}`} className="flex flex-col overflow-hidden rounded-lg border border-line">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-3">
        <p className="text-body font-semibold text-ink">Conversa com {demand.organization.name}</p>
        {questions.length > 0 && (
          <p className="text-caption text-ink-3">
            {pluralize(questions.length, 'pergunta', 'perguntas')} · {pluralize(answered, 'respondida', 'respondidas')}
          </p>
        )}
      </header>

      <div ref={threadRef} tabIndex={0} aria-label="Mensagens" className="max-h-[min(440px,55vh)] min-h-[140px] overflow-y-auto overscroll-contain bg-canvas px-4 py-4">
        {questions.length > 0 ? (
          <ol className="space-y-5">
            {questions.map((question) => (
              <Exchange key={question.id} question={question} />
            ))}
          </ol>
        ) : (
          <p className="flex min-h-[108px] items-center justify-center text-center text-small text-ink-3">
            Nenhuma pergunta ainda. A resposta que você receber fica aqui para os próximos docentes.
          </p>
        )}
      </div>

      {demand.status === 'open' ? (
        <form onSubmit={submit} className="border-t border-line bg-surface p-3">
          <label htmlFor={fieldId} className="sr-only">
            Sua pergunta para {demand.organization.name}
          </label>
          <div className="flex items-end gap-2">
            <Textarea
              id={fieldId}
              rows={2}
              maxLength={QUESTION_LIMIT}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Pergunte a ${demand.organization.name} o que falta para você decidir`}
              style={{ resize: 'none' }}
              className="max-h-40 min-h-[44px] flex-1 text-small"
            />
            <Button type="submit" variant="primary" size="lg" aria-label="Enviar pergunta" disabled={!text.trim() || ask.isPending} className="shrink-0">
              <SendIcon size={16} />
              <span className="hidden sm:inline">Enviar</span>
            </Button>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-0.5 text-caption text-ink-3">
            <span>A organização recebe no portal dela. Enter envia, Shift+Enter quebra a linha.</span>
            {text.length > QUESTION_LIMIT * 0.8 && (
              <span className="tabular-nums">
                {text.length}/{QUESTION_LIMIT}
              </span>
            )}
          </div>
          {ask.isError && (
            <p role="alert" className="mt-2 text-small text-critical">
              {ask.error.message}
            </p>
          )}
        </form>
      ) : (
        <p className="border-t border-line bg-surface px-4 py-3 text-small text-ink-3">
          {isMyProject
            ? 'A organização aceitou sua proposta. Fale com ela pelo contato que aparece na proposta.'
            : 'A organização está no limite de turmas. As perguntas voltam a abrir quando a demanda voltar para o cardápio.'}
        </p>
      )}
    </section>
  );
};
