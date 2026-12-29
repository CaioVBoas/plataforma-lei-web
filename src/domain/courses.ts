/** Os cursos que usam o catálogo de cadeiras. */
export type CourseProgram = 'CC' | 'EC' | 'SI' | 'IA';

/** Quantas cadeiras um docente pode escolher no cadastro. */
export const MAX_COURSES_PER_TEACHER = 40;

export const COURSE_PROGRAMS = ['CC', 'EC', 'SI', 'IA'] as const satisfies readonly CourseProgram[];

export const PROGRAM_LABELS: Record<CourseProgram, string> = {
  CC: 'Ciência da Computação',
  EC: 'Engenharia da Computação',
  SI: 'Sistemas de Informação',
  IA: 'Inteligência Artificial',
};

/**
 * Uma cadeira do catálogo. Há nomes repetidos (uma cadeira por curso), por isso
 * o código e os cursos acompanham o nome; boa parte das cadeiras não tem código.
 */
export interface CourseOption {
  key: string;
  code: string | null;
  name: string;
  programs: CourseProgram[];
}

/** Código e cursos de uma cadeira. Nomes repetidos se distinguem por essa linha. */
export const courseDetails = (course: CourseOption) => `${course.code ?? 'Sem código'} · Cursos: ${course.programs.join(', ')}`;

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Cada palavra digitada precisa aparecer no nome ou no código, sem diferenciar acento nem maiúscula. */
export const filterCourses = (courses: CourseOption[], query: string, program: CourseProgram | null) => {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return courses.filter((course) => {
    if (program && !course.programs.includes(program)) return false;
    const haystack = plain(`${course.name} ${course.code ?? ''}`);
    return words.every((word) => haystack.includes(word));
  });
};
