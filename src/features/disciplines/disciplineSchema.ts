import { z } from 'zod';
import { CLASS_DATE_FIELDS, classDateProblem } from '@/domain/classDates';
import type { ClassDates, SemesterCalendar } from '@/domain/types';

const wholeNumber = (message: string) => z.number({ error: message }).int(message).min(1, message);

const dates = z.object({ linkDeadline: z.string(), midtermAt: z.string(), finalAt: z.string(), endsAt: z.string() });

export const sameDates = (a: ClassDates, b: ClassDates) => CLASS_DATE_FIELDS.every((field) => a[field] === b[field]);

/** `current` são as datas que a turma já tem: sem mudança nelas, não há o que cobrar. */
const checkedDates = (semester: SemesterCalendar, current?: ClassDates) =>
  dates.superRefine((values, context) => {
    if (current && sameDates(values, current)) return;
    const missing = CLASS_DATE_FIELDS.filter((field) => !values[field]);
    for (const field of missing) context.addIssue({ code: 'custom', path: [field], message: 'Informe a data.' });
    if (missing.length > 0) return;
    const problem = classDateProblem(values, semester, current?.linkDeadline);
    if (problem) context.addIssue({ code: 'custom', path: [problem.field], message: problem.message });
  });

export const newClassSchema = (semester: SemesterCalendar) =>
  z.object({
    courseKey: z.string().min(1, 'Escolha uma das suas cadeiras aprovadas.'),
    students: wholeNumber('Informe quantos estudantes a turma tem.'),
    dates: checkedDates(semester),
  });

export type NewClassFormValues = z.infer<ReturnType<typeof newClassSchema>>;

/** Em turma com cadeira do catálogo, nome e código vêm dele e não são cobrados. */
export const disciplineSchema = (semester: SemesterCalendar, current: ClassDates, fromCatalog: boolean) =>
  z
    .object({
      name: fromCatalog ? z.string() : z.string().trim().min(1, 'Informe o nome da turma.'),
      code: fromCatalog ? z.string() : z.string().trim().min(1, 'Informe o código da cadeira.'),
      level: z.enum(['intro', 'intermediate', 'advanced']),
      students: wholeNumber('Informe quantos estudantes a turma tem.'),
      teamSize: wholeNumber('Informe quantas pessoas por equipe.'),
      skills: z.array(z.string()),
      dates: checkedDates(semester, current),
    })
    .refine((values) => values.teamSize <= values.students, { path: ['teamSize'], message: 'A equipe não pode ser maior que a turma.' });

export type DisciplineFormValues = z.infer<ReturnType<typeof disciplineSchema>>;
