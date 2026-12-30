import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { QueryView } from '@/components/feedback/queryStates';
import { ChoiceChips } from '@/components/ui/choiceChips';
import { Field, FormGroup, Input } from '@/components/ui/formControls';
import { Tag } from '@/components/ui/tag';
import { EMPTY_CLASS_DATES } from '@/domain/classDates';
import type { CourseLevel, SemesterCalendar } from '@/domain/types';
import { cn } from '@/utils/cn';
import { useSkillCatalog } from '../useDisciplines';
import { disciplineSchema, sameDates, type DisciplineFormValues } from '../disciplineSchema';
import type { DisciplineInput, DisciplineWithUsage } from '../types';
import { ClassDatesFields } from './classDatesFields';
import { LEVEL_COPY } from '../utils/disciplinePresentation';

const LEVELS: CourseLevel[] = ['intro', 'intermediate', 'advanced'];

/** Escolha única, com o mesmo desenho das competências para o formulário não ter dois idiomas. */
const LevelPicker = ({ value, onChange }: { value: CourseLevel; onChange: (level: CourseLevel) => void }) => (
  <div role="radiogroup" aria-label="Em que altura do curso a turma está" className="grid gap-1.5 sm:grid-cols-3">
    {LEVELS.map((level) => {
      const selected = value === level;
      return (
        <button
          key={level}
          type="button"
          role="radio"
          aria-checked={selected}
          onClick={() => onChange(level)}
          className={cn(
            'flex flex-col items-start rounded-md border px-3 py-2 text-left transition-colors duration-100',
            selected ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface hover:border-ink-3',
          )}
        >
          <span className={cn('text-small font-medium', selected ? 'text-accent' : 'text-ink')}>{LEVEL_COPY[level].label}</span>
          <span className="text-small text-ink-3">{LEVEL_COPY[level].periods}</span>
        </button>
      );
    })}
  </div>
);

interface DisciplineFormProps {
  formId: string;
  discipline: DisciplineWithUsage;
  calendar: SemesterCalendar;
  onSubmit: (input: DisciplineInput) => void;
}

/** Só os campos da edição. Quem usa decide onde ficam os botões e aponta para o formulário pelo `formId`. */
export const DisciplineForm = ({ formId, discipline, calendar, onSubmit }: DisciplineFormProps) => {
  const catalog = useSkillCatalog();
  const fromCatalog = discipline.courseKey !== null;
  const currentDates = discipline.dates ?? EMPTY_CLASS_DATES;
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<DisciplineFormValues>({
    resolver: zodResolver(disciplineSchema(calendar, currentDates, fromCatalog)),
    defaultValues: { ...discipline, dates: currentDates },
  });

  const [students, teamSize, skills] = useWatch({ control, name: ['students', 'teamSize', 'skills'] });
  const teams = students > 0 && teamSize > 0 ? Math.max(1, Math.floor(students / teamSize)) : 0;

  const submit = ({ name, code, dates, ...values }: DisciplineFormValues) =>
    onSubmit({ ...values, ...(!fromCatalog && { name, code }), ...(!sameDates(dates, currentDates) && { dates }) });

  return (
    <form id={formId} onSubmit={handleSubmit(submit)} noValidate className="@container">
      <FormGroup title="Identificação" hint={fromCatalog ? 'Vem do catálogo de cadeiras.' : undefined}>
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field label="Nome" htmlFor={`${formId}-name`} error={errors.name?.message}>
            {fromCatalog ? (
              <Input id={`${formId}-name`} readOnly value={discipline.name} />
            ) : (
              <Input id={`${formId}-name`} placeholder="Ex.: Projetos de Software" {...register('name')} />
            )}
          </Field>
          <Field label="Código" htmlFor={`${formId}-code`} error={errors.code?.message}>
            {fromCatalog ? (
              <Input id={`${formId}-code`} readOnly value={discipline.code || 'Sem código'} />
            ) : (
              <Input id={`${formId}-code`} placeholder="Ex.: IF1015" {...register('code')} />
            )}
          </Field>
        </div>
      </FormGroup>

      <FormGroup title="Tamanho da turma" hint="Define quantas equipes a turma forma.">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Estudantes" htmlFor={`${formId}-students`} error={errors.students?.message}>
            <Input id={`${formId}-students`} type="number" min={1} inputMode="numeric" {...register('students', { valueAsNumber: true })} />
          </Field>
          <Field label="Por equipe" htmlFor={`${formId}-team`} error={errors.teamSize?.message}>
            <Input id={`${formId}-team`} type="number" min={1} inputMode="numeric" {...register('teamSize', { valueAsNumber: true })} />
          </Field>
        </div>
        {teams > 0 && (
          <p aria-live="polite" className="mt-3 rounded-md border border-fact-line bg-fact px-3.5 py-2.5 text-small text-ink-2">
            <span className="font-semibold text-brand-strong">{teams === 1 ? '1 equipe' : `${teams} equipes`}</span> de até {teamSize} pessoas.
          </p>
        )}
      </FormGroup>

      <FormGroup title="Altura do curso" hint="Demandas que pedem mais do que a turma dá conta não aparecem como compatíveis.">
        <Controller control={control} name="level" render={({ field }) => <LevelPicker value={field.value} onChange={field.onChange} />} />
      </FormGroup>

      <FormGroup
        title="O que a turma trabalha"
        hint="Opcional. Sem competências, não dá para dizer quais demandas combinam. Com elas, uma demanda combina quando a turma cobre pelo menos metade das pedidas."
        aside={<Tag tone={skills.length > 0 ? 'positive' : 'neutral'}>{skills.length === 1 ? '1 marcada' : `${skills.length} marcadas`}</Tag>}
      >
        <QueryView query={catalog} loadingLabel="Carregando as competências">
          {(options) => (
            <Controller control={control} name="skills" render={({ field }) => <ChoiceChips label="Competências da turma" options={options} value={field.value} onChange={field.onChange} />} />
          )}
        </QueryView>
      </FormGroup>

      <FormGroup title="Datas da turma" hint="Mudar as datas não altera as etapas de projetos já aceitos.">
        <ClassDatesFields formId={formId} register={(field) => register(`dates.${field}`)} errors={errors.dates} />
      </FormGroup>
    </form>
  );
};
