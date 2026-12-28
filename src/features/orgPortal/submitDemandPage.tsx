import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { useForm, useWatch, type Path } from 'react-hook-form';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { LoadingState, QueryView } from '@/components/feedback/queryStates';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { MissingFieldsDialog, type MissingItem } from '@/components/ui/missingFieldsDialog';
import { visibleError } from '@/utils/formProblems';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { SaveIcon, SendIcon } from '@/components/ui/icons';
import { Page } from '@/components/ui/page';
import { canEditSubmission, EMPTY_DRAFT, isTriageQuestion } from '@/domain/submission';
import type { DemandSubmission } from '@/domain/types';
import { paths } from '@/routes/paths';
import { AiNotice } from './components/aiNotice';
import { ConsentBox } from './components/consentBox';
import { DemandFields } from './components/demandFields';
import { ReviewNote } from './components/reviewNote';
import { useOrgDemand, useSaveDraft, useSubmitForReview } from './useOrgPortal';
import { demandFormSchema, FIELD_COPY, FORM_FIELDS, toDraft, toFormValues, type DemandFormValues } from './utils/demandForm';

/** A primeira mensagem de erro de um campo, também dentro de listas (ofertas, referências). */
const firstMessage = (error: unknown): string | undefined => {
  if (!error || typeof error !== 'object') return undefined;
  const record = error as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message) return record.message;
  for (const [key, value] of Object.entries(record)) {
    if (key === 'ref') continue;
    const message = firstMessage(value);
    if (message) return message;
  }
  return undefined;
};

/** O que acontece depois do envio, dito antes de enviar para ninguém esperar um sistema pronto na semana seguinte. */
const NEXT_STEPS = [
  'O texto é analisado. Se faltar algo, chega uma pergunta.',
  'Aprovada, entra no cardápio dos docentes.',
  'Um docente pergunta o que precisar e leva para a turma.',
  'Vocês recebem o contato e marcam a primeira reunião.',
];

const SubmitForm = ({ submission }: { submission?: DemandSubmission }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const save = useSaveDraft();
  const submit = useSubmitForReview();
  const base = submission ?? EMPTY_DRAFT;

  const {
    register,
    control,
    handleSubmit,
    trigger,
    getValues,
    getFieldState,
    setFocus,
    reset,
    formState: { errors, isDirty },
    // Confere a cada letra: erro de tamanho aparece na hora; o "falta preencher" espera o envio.
  } = useForm<DemandFormValues>({ mode: 'onChange', resolver: zodResolver(demandFormSchema), defaultValues: toFormValues(base) });
  const [problems, setProblems] = useState<MissingItem[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [consent, setConsent] = useState(false);
  const consentRef = useRef<HTMLInputElement>(null);
  const consentError = attempted && !consent ? 'Marque a caixa para enviar.' : undefined;
  const values = useWatch({ control }) as DemandFormValues;
  // Antes de tentar enviar, só aparecem os erros de campos já escritos.
  const shownErrors = Object.fromEntries(
    Object.entries(errors).filter(([field, error]) => visibleError(firstMessage(error), values[field as keyof DemandFormValues], attempted)),
  ) as typeof errors;
  const busy = save.isPending || submit.isPending;
  const sendLabel = submission?.stage === 'needs-changes' ? 'Enviar de novo' : 'Enviar para análise';

  const focusField = (field: keyof DemandFormValues) => setFocus(FIELD_COPY[field].focus as Path<DemandFormValues>);

  const saveDraft = () => {
    const current = getValues();
    if (!current.description.trim()) {
      setProblems([{ label: FIELD_COPY.description.label, fix: 'Escreva o que acontece hoje antes de guardar.', onGo: () => focusField('description') }]);
      return;
    }
    save.mutate(
      { id: submission?.id, draft: toDraft(current, base) },
      {
        onSuccess: (saved) => {
          reset(current);
          toast.show('Rascunho salvo. Só vocês veem até enviar.');
          if (!submission) navigate(paths.orgEditDemand(saved.id), { replace: true });
        },
      },
    );
  };

  /** Enviar pergunta antes: durante a análise o texto não muda. */
  const askToSend = async () => {
    setAttempted(true);
    await trigger(FORM_FIELDS);
    const found = FORM_FIELDS.flatMap((field) => {
      const message = firstMessage(getFieldState(field).error);
      return message ? [{ label: FIELD_COPY[field].label, fix: message, onGo: () => focusField(field) }] : [];
    });
    if (!consent) found.push({ label: 'Consentimento', fix: 'Marque a caixa para enviar.', onGo: () => consentRef.current?.focus() });
    if (found.length > 0) setProblems(found);
    else setConfirming(true);
  };

  const send = handleSubmit((formValues) =>
    submit.mutate(
      { id: submission?.id, draft: toDraft(formValues, base), consent },
      {
        onSuccess: (sent) => {
          toast.show('Demanda enviada. Agora ela está em análise.');
          navigate(paths.orgDemand(sent.id), { replace: true });
        },
      },
    ),
  );

  const error = save.error ?? submit.error;

  return (
    <form onSubmit={(event) => event.preventDefault()} noValidate className="max-w-[720px]">
      {submission?.review && submission.stage === 'needs-changes' && <ReviewNote review={submission.review} />}

      <div className="rounded-xl border border-line bg-surface p-5 sm:p-8">
        <DemandFields register={register} control={control} errors={shownErrors} values={values} />

        <section className="mt-10 border-t border-line pt-6">
          <h2 className="text-body font-semibold text-ink">Depois de enviar</h2>
          <ol className="mt-3 space-y-2.5">
            {NEXT_STEPS.map((text, index) => (
              <li key={text} className="flex gap-3 text-small text-ink-2">
                <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-monogram text-caption font-semibold text-monogram-ink">
                  {index + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-8 flex flex-col gap-4">
          <ConsentBox ref={consentRef} checked={consent} onChange={setConsent} error={consentError} />
          <AiNotice />
        </div>

        {error && (
          <p role="alert" className="mt-6 text-small text-critical">
            {error.message}
          </p>
        )}

        {/* No celular os botões ficam um embaixo do outro, na largura toda, com o principal em cima. */}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button variant="secondary" size="xl" className="w-full sm:w-auto" onClick={saveDraft} disabled={busy || (!isDirty && Boolean(submission))}>
            <SaveIcon size={20} />
            {save.isPending ? 'Guardando' : 'Guardar e continuar depois'}
          </Button>
          <Button variant="primary" size="xl" className="w-full sm:w-auto" onClick={askToSend} disabled={busy}>
            <SendIcon size={20} />
            {submit.isPending ? 'Enviando' : sendLabel}
          </Button>
        </div>
      </div>

      {problems && <MissingFieldsDialog description="Preencha o que está abaixo." items={problems} onClose={() => setProblems(null)} />}
      {confirming && (
        <ConfirmDialog
          tone="action"
          icon={<SendIcon size={26} />}
          title="Enviar a demanda?"
          description={
            isTriageQuestion(submission?.review)
              ? 'O texto é analisado de novo. Enquanto isso, vocês não editam.'
              : 'O texto é analisado. Enquanto isso, vocês não editam. Se faltar algo, chega uma pergunta por aqui.'
          }
          confirmLabel="Sim, enviar"
          confirmIcon={<SendIcon size={20} />}
          cancelLabel="Revisar mais"
          pending={submit.isPending}
          pendingLabel="Enviando"
          error={submit.error?.message}
          onConfirm={() => void send()}
          onClose={() => setConfirming(false)}
        />
      )}
    </form>
  );
};

const NewDemand = () => (
  <Page title="Submeter demanda" subtitle="São quatro perguntas. Escrevam do jeito que vocês falam." back={{ to: paths.orgDemands(), label: 'Demandas' }}>
    <SubmitForm />
  </Page>
);

const EditDemand = ({ id }: { id: string }) => {
  const detail = useOrgDemand(id);

  if (detail.isPending) {
    return (
      <Page title="Editar demanda" back={{ to: paths.orgDemand(id), label: 'Demanda' }}>
        <LoadingState />
      </Page>
    );
  }
  // Publicada ou em análise não se edita por aqui: volta para o detalhe, que explica o porquê.
  if (detail.data && (detail.data.kind !== 'submission' || !canEditSubmission(detail.data.submission))) return <Navigate to={paths.orgDemand(id)} replace />;

  return (
    <Page title="Editar demanda" back={{ to: paths.orgDemand(id), label: 'Demanda' }}>
      <QueryView query={detail}>
        {(data) =>
          data.kind === 'submission' ? (
            <SubmitForm key={data.submission.id} submission={data.submission} />
          ) : (
            <p className="text-small text-ink-2">
              Não deu para abrir esta demanda.{' '}
              <Link to={paths.orgDemands()} className={textLinkClassName}>
                Voltar às demandas
              </Link>
            </p>
          )
        }
      </QueryView>
    </Page>
  );
};

/** Nova demanda ou edição de rascunho e de demanda devolvida, nas mesmas quatro perguntas. */
export const SubmitDemandPage = () => {
  const { demandId } = useParams();
  return demandId ? <EditDemand id={demandId} /> : <NewDemand />;
};
