import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { Field, FormGroup, Input } from '@/components/ui/formControls';
import { EMPTY_CLASS_DATES } from '@/domain/classDates';
import type { SemesterCalendar } from '@/domain/types';
import { useApprovedCourses } from '@/features/account/useAccount';
import { CourseChoice } from '@/features/courses/components/courseChoice';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { newClassSchema, type NewClassFormValues } from '../disciplineSchema';
import { ClassDatesFields } from './classDatesFields';

interface NewClassFormProps {
  formId: string;
  calendar: SemesterCalendar;
  onSubmit: (values: NewClassFormValues) => void;
}

export const NewClassForm = ({ formId, calendar, onSubmit }: NewClassFormProps) => {
  const courses = useApprovedCourses();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NewClassFormValues>({
    resolver: zodResolver(newClassSchema(calendar)),
    defaultValues: { courseKey: '', students: 40, dates: EMPTY_CLASS_DATES },
  });

  if (courses.data?.length === 0) {
    return (
      <div>
        <p className="text-body text-ink-2">
          Você ainda não tem cadeira aprovada, e a turma é cadastrada a partir de uma delas. Peça a cadeira no seu perfil; ela aparece aqui quando for aprovada.
        </p>
        <Link to={paths.account} className={cn(buttonClassName({ variant: 'primary' }), 'mt-4')}>
          Ir para o meu perfil
        </Link>
      </div>
    );
  }

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="@container">
      <FormGroup title="Cadeira" hint="Só as suas cadeiras aprovadas.">
        <Controller
          control={control}
          name="courseKey"
          render={({ field }) => (
            <CourseChoice
              id={`${formId}-course`}
              single
              courses={courses}
              value={field.value ? [field.value] : []}
              onChange={(keys) => field.onChange(keys[0] ?? '')}
              error={errors.courseKey?.message}
            />
          )}
        />
      </FormGroup>

      <FormGroup title="Tamanho da turma">
        <Field label="Estudantes" htmlFor={`${formId}-students`} error={errors.students?.message}>
          <Input id={`${formId}-students`} type="number" min={1} inputMode="numeric" {...register('students', { valueAsNumber: true })} />
        </Field>
      </FormGroup>

      <FormGroup title="Datas da turma" hint="As demandas são propostas até o prazo do SIGAA.">
        <ClassDatesFields formId={formId} register={(field) => register(`dates.${field}`)} errors={errors.dates} />
      </FormGroup>
    </form>
  );
};
