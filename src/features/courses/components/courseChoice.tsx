import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { QueryView } from '@/components/feedback/queryStates';
import { Button } from '@/components/ui/button';
import { FilterDropdown, type FilterOption } from '@/components/ui/filterDropdown';
import { Field, SearchInput } from '@/components/ui/formControls';
import { CheckIcon } from '@/components/ui/icons';
import { COURSE_PROGRAMS, MAX_COURSES_PER_TEACHER, PROGRAM_LABELS, courseDetails, filterCourses, type CourseOption, type CourseProgram } from '@/domain/courses';
import { cn } from '@/utils/cn';
import { CourseLine, CourseSituation } from './courseLine';

const PROGRAM_OPTIONS: FilterOption<'todos' | CourseProgram>[] = [
  { value: 'todos', label: 'Todos os cursos' },
  ...COURSE_PROGRAMS.map((program) => ({ value: program, label: PROGRAM_LABELS[program] })),
];

interface CourseChoiceProps {
  /** O id do campo de busca: a fase abre com o cursor nele. */
  id: string;
  courses: Pick<UseQueryResult<CourseOption[]>, 'isPending' | 'isError' | 'error' | 'data' | 'refetch'>;
  /** As chaves escolhidas, na ordem em que foram escolhidas. */
  value: string[];
  onChange: (keys: string[]) => void;
  /** Cadeiras já aprovadas: ficam escolhidas, sem "Tirar". */
  fixed?: string[];
  /** Cadeiras que o docente já tem, para mostrar as que saíram do catálogo. */
  known?: CourseOption[];
  error?: string;
  /** Uma cadeira só: escolher outra troca a escolhida. */
  single?: boolean;
}

/**
 * Escolha de cadeiras, usada no cadastro, na correção, no perfil e na turma nova:
 * as escolhidas ficam sempre à vista, com "Tirar"; abaixo, a busca por nome ou
 * código e o filtro por curso. Chave que saiu do catálogo continua na lista,
 * para poder ser tirada.
 */
export const CourseChoice = ({ id, courses, value, onChange, fixed = [], known = [], error, single = false }: CourseChoiceProps) => {
  const [query, setQuery] = useState('');
  const [program, setProgram] = useState<'todos' | CourseProgram>('todos');
  const full = value.length >= MAX_COURSES_PER_TEACHER;

  const toggle = (key: string) => {
    if (fixed.includes(key)) return;
    if (value.includes(key)) onChange(value.filter((item) => item !== key));
    else onChange(single ? [key] : [...value, key]);
  };

  const lookup = (key: string) => courses.data?.find((course) => course.key === key) ?? known.find((course) => course.key === key);

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-lg border border-line bg-surface p-4">
        <p className="text-small font-semibold text-ink">{single ? 'Cadeira da turma' : `Escolhidas: ${value.length}`}</p>
        {value.length === 0 ? (
          <p className="mt-1 text-small text-ink-3">Nenhuma ainda. Busque abaixo e toque na cadeira {single ? 'desta turma' : 'que você ensina'}.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {value.map((key) => {
              const course = lookup(key);
              const isFixed = fixed.includes(key);
              return (
                <li key={key} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  {course ? (
                    <CourseLine course={course} />
                  ) : (
                    <span className="min-w-0 flex-1 text-small text-ink-2">{courses.isPending ? 'Carregando a cadeira' : 'Esta cadeira não está mais no catálogo.'}</span>
                  )}
                  {isFixed && <CourseSituation status="APPROVED" />}
                  {!isFixed && (
                    <Button variant="destructive" size="sm" onClick={() => toggle(key)} aria-label={course ? `Tirar ${course.name}, ${courseDetails(course)}` : 'Tirar cadeira que não está mais no catálogo'}>
                      Tirar
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Field
        label="Buscar cadeira"
        htmlFor={id}
        required
        hint="Pelo nome ou pelo código. Cadeira com o mesmo nome em mais de um curso se distingue pelo código e pelos cursos."
        error={error}
      >
        <SearchInput id={id} type="search" autoComplete="off" placeholder="Ex.: Banco de Dados ou IF1011" value={query} onChange={(event) => setQuery(event.target.value)} containerClassName="w-full flex-none" />
      </Field>

      <FilterDropdown label="Curso" value={program} options={PROGRAM_OPTIONS} defaultValue="todos" onChange={setProgram} />

      <QueryView query={courses} loadingLabel="Carregando as cadeiras">
        {(options) => {
          const found = filterCourses(options, query, program === 'todos' ? null : program);
          if (found.length === 0) {
            return <p className="py-6 text-center text-small text-ink-2">Nenhuma cadeira com essa busca. Tente só uma parte do nome ou do código.</p>;
          }
          return (
            <div>
              <p aria-live="polite" className="mb-2 text-small text-ink-2">
                {found.length === 1 ? '1 cadeira' : `${found.length} cadeiras`}
                {full && ` · máximo de ${MAX_COURSES_PER_TEACHER} escolhidas`}
              </p>
              <ul aria-label="Cadeiras do catálogo" className="max-h-[24rem] divide-y divide-line overflow-y-auto rounded-lg border border-line-strong">
                {found.map((course) => {
                  const selected = value.includes(course.key);
                  const isFixed = fixed.includes(course.key);
                  return (
                    <li key={course.key}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        disabled={isFixed || (!selected && full)}
                        onClick={() => toggle(course.key)}
                        className={cn('flex min-h-14 w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-canvas disabled:cursor-not-allowed', selected && 'bg-accent-soft', !selected && full && 'opacity-40')}
                      >
                        <CourseLine course={course} />
                        <span aria-hidden="true" className={cn('flex size-6 shrink-0 items-center justify-center rounded-full border', selected ? 'border-accent bg-accent text-white' : 'border-line-strong bg-surface')}>
                          {selected && <CheckIcon size={14} strokeWidth={2.2} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        }}
      </QueryView>
    </div>
  );
};
