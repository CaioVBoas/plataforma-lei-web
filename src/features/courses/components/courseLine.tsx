import { courseDetails, type CourseOption } from '@/domain/courses';

/** O nome da cadeira com código e cursos embaixo; o código ausente aparece como "Sem código". */
export const CourseLine = ({ course }: { course: CourseOption }) => (
  <span className="min-w-0 flex-1">
    <span className="block text-body text-ink [overflow-wrap:anywhere]">{course.name}</span>
    <span className="mt-0.5 block text-small text-ink-2">{courseDetails(course)}</span>
  </span>
);

/** Só para ler: as cadeiras de uma pessoa, uma por linha. */
export const CourseList = ({ courses }: { courses: CourseOption[] }) => (
  <ul className="flex flex-col gap-3">
    {courses.map((course) => (
      <li key={course.key} className="flex flex-col">
        <span className="text-body text-ink [overflow-wrap:anywhere]">{course.name}</span>
        <span className="text-small text-ink-2">{courseDetails(course)}</span>
      </li>
    ))}
  </ul>
);
