import type { UseFormRegisterReturn } from 'react-hook-form';
import { Field, Input } from '@/components/ui/formControls';
import { CLASS_DATE_FIELDS, CLASS_DATE_LABELS } from '@/domain/classDates';
import type { ClassDates } from '@/domain/types';

interface ClassDatesFieldsProps {
  formId: string;
  register: (field: keyof ClassDates) => UseFormRegisterReturn;
  errors?: Partial<Record<keyof ClassDates, { message?: string }>>;
}

export const ClassDatesFields = ({ formId, register, errors }: ClassDatesFieldsProps) => (
  <div className="grid gap-3 sm:grid-cols-2">
    {CLASS_DATE_FIELDS.map((field) => (
      <Field key={field} label={CLASS_DATE_LABELS[field]} htmlFor={`${formId}-${field}`} error={errors?.[field]?.message}>
        <Input id={`${formId}-${field}`} type="date" {...register(field)} />
      </Field>
    ))}
  </div>
);
