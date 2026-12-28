import { forwardRef, type InputHTMLAttributes } from 'react';
import { Field, Input } from '@/components/ui/formControls';
import { CLASS_LIMIT } from '@/domain/classLimit';

interface ClassLimitFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  error?: string;
}

/** A pergunta do limite de turmas, igual no cadastro e no primeiro acesso de quem já tinha conta. */
export const ClassLimitField = forwardRef<HTMLInputElement, ClassLimitFieldProps>(({ id, error, ...props }, ref) => (
  <Field
    label="Com quantas turmas vocês querem trabalhar ao mesmo tempo?"
    htmlFor={id}
    required
    help="Cada turma que vocês aceitarem ocupa um lugar, e o lugar volta quando o projeto termina."
    hint={`Um número de ${CLASS_LIMIT.min} a ${CLASS_LIMIT.max}. Depois não dá para mudar.`}
    error={error}
  >
    <Input ref={ref} id={id} inputMode="numeric" autoComplete="off" placeholder="Ex.: 2" className="h-14 text-center text-h3 tabular-nums" {...props} />
  </Field>
));
ClassLimitField.displayName = 'ClassLimitField';
