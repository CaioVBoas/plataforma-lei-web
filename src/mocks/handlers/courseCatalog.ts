import type { CourseOption } from '@/domain/courses';
import { RuleError } from '../db';
import { COURSE_CATALOG } from '../seed/courseCatalog';

/** As opções do catálogo, em ordem de nome, como a API as devolve. */
export const listOptions = (): CourseOption[] => [...COURSE_CATALOG].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

/** Cadeiras pelas chaves escolhidas; chave que não existe é recusada, como na API. */
export const findCourses = (keys: string[]): CourseOption[] =>
  keys.map((key) => {
    const course = COURSE_CATALOG.find((candidate) => candidate.key === key);
    if (!course) throw new RuleError('Uma das cadeiras escolhidas não está mais no catálogo. Escolha de novo.');
    return course;
  });
