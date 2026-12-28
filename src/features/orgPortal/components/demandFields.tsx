import { useFieldArray, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/formControls';
import { CloseIcon, InfoIcon, PlusIcon, TrashIcon } from '@/components/ui/icons';
import { DEMAND_QUESTIONS, SUBMISSION_LIMITS } from '@/domain/submission';
import { cn } from '@/utils/cn';
import type { DemandFormValues } from '../utils/demandForm';

/** O exemplo embaixo do campo e, só quando chega perto, quanto do limite já foi usado. */
const Example = ({ text, value, limit }: { text: string; value: string; limit: number }) => (
  <span className="flex justify-between gap-3">
    <span>{text}</span>
    {value.length > limit * 0.8 && (
      <span className={cn('tabular-nums', value.length > limit ? 'text-critical' : 'text-ink-3')}>
        {value.length}/{limit}
      </span>
    )}
  </span>
);

const FieldError = ({ id, message }: { id: string; message?: string }) =>
  message ? (
    <p id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-small font-medium text-critical">
      <InfoIcon size={16} className="mt-0.5 shrink-0" />
      {message}
    </p>
  ) : null;

interface DemandFieldsProps {
  register: UseFormRegister<DemandFormValues>;
  control: Control<DemandFormValues>;
  errors: FieldErrors<DemandFormValues>;
  values: DemandFormValues;
}

/** As quatro perguntas, em linguagem de todo dia e cada uma com um exemplo. */
export const DemandFields = ({ register, control, errors, values }: DemandFieldsProps) => {
  const offers = useFieldArray({ control, name: 'offers' });
  const references = useFieldArray({ control, name: 'references' });
  const offersError = errors.offers?.message ?? errors.offers?.root?.message;

  return (
    <div className="flex flex-col gap-7">
      <Field
        label={DEMAND_QUESTIONS.description}
        htmlFor="demanda-hoje"
        required
        hint={
          <Example
            text="Ex.: Marcamos as consultas num caderno. Quando alguém falta, o horário fica vazio."
            value={values.description}
            limit={SUBMISSION_LIMITS.description}
          />
        }
        error={errors.description?.message}
      >
        <Textarea id="demanda-hoje" rows={6} aria-invalid={Boolean(errors.description)} aria-describedby="demanda-hoje-desc" {...register('description')} />
      </Field>
      <Field
        label={DEMAND_QUESTIONS.affectedPublic}
        htmlFor="demanda-quem"
        required
        hint={<Example text="Ex.: Uns 200 pacientes por mês e as duas atendentes." value={values.affectedPublic} limit={SUBMISSION_LIMITS.affectedPublic} />}
        error={errors.affectedPublic?.message}
      >
        <Input id="demanda-quem" aria-invalid={Boolean(errors.affectedPublic)} aria-describedby="demanda-quem-desc" {...register('affectedPublic')} />
      </Field>
      <Field
        label={DEMAND_QUESTIONS.expectedOutcome}
        htmlFor="demanda-ajuda"
        required
        hint={<Example text="Ex.: Um jeito de lembrar o paciente na véspera." value={values.expectedOutcome} limit={SUBMISSION_LIMITS.expectedOutcome} />}
        error={errors.expectedOutcome?.message}
      >
        <Textarea id="demanda-ajuda" rows={3} aria-invalid={Boolean(errors.expectedOutcome)} aria-describedby="demanda-ajuda-desc" {...register('expectedOutcome')} />
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-small font-medium text-ink-2">
          {DEMAND_QUESTIONS.offers} <span className="text-caption text-ink-3">Obrigatório</span>
        </legend>
        <ul className="flex flex-col gap-2">
          {offers.fields.map((field, index) => (
            <li key={field.id} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor={`oferta-${field.id}`} className="sr-only">
                  Item {index + 1}
                </label>
                <Input
                  id={`oferta-${field.id}`}
                  aria-invalid={Boolean(offersError || errors.offers?.[index]?.value)}
                  aria-describedby={errors.offers?.[index]?.value ? `oferta-${field.id}-erro` : 'ofertas-desc'}
                  {...register(`offers.${index}.value`)}
                />
                <FieldError id={`oferta-${field.id}-erro`} message={errors.offers?.[index]?.value?.message} />
              </div>
              {offers.fields.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remover item ${index + 1}`}
                  onClick={() => offers.remove(index)}
                  className="flex size-10 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-fill hover:text-ink"
                >
                  <CloseIcon size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
        {offersError ? (
          <FieldError id="ofertas-desc" message={offersError} />
        ) : (
          <p id="ofertas-desc" className="mt-1.5 text-small text-ink-3">
            Ex.: Uma conversa com a equipe, uma visita, uma planilha sem nomes.
          </p>
        )}
        {offers.fields.length < SUBMISSION_LIMITS.maxOffers && (
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => offers.append({ value: '' })}>
            <PlusIcon size={16} />
            Adicionar outra
          </Button>
        )}
      </fieldset>

      {references.fields.length > 0 && (
        <div>
          <p className="mb-1.5 text-small font-medium text-ink-2">Referências que vocês indicaram antes</p>
          <ul className="flex flex-col gap-2">
            {references.fields.map((field, index) => (
              <li key={field.id} className="flex items-center justify-between gap-3 rounded-md border border-line px-3.5 py-2.5">
                <span className="min-w-0">
                  <span className="block text-small font-medium break-words text-ink">{field.name}</span>
                  <span className="block truncate text-small text-ink-3">{field.url}</span>
                </span>
                <Button variant="destructive" size="sm" aria-label={`Remover ${field.name}`} onClick={() => references.remove(index)}>
                  <TrashIcon size={16} />
                  Remover
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
