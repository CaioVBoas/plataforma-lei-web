import { courseDetails, type CourseOption } from '@/domain/courses';
import type { SignupStatus } from '@/domain/types';
import { StatusLabel, type StatusTone } from '@/components/ui/statusLabel';

/** O nome da cadeira com código e cursos embaixo; o código ausente aparece como "Sem código". */
export const CourseLine = ({ course }: { course: CourseOption }) => (
  <span className="min-w-0 flex-1">
    <span className="block text-body text-ink [overflow-wrap:anywhere]">{course.name}</span>
    <span className="mt-0.5 block text-small text-ink-2">{courseDetails(course)}</span>
  </span>
);

const SITUATION: Record<SignupStatus, { label: string; tone: StatusTone }> = {
  PENDING: { label: 'Em análise', tone: 'caution' },
  APPROVED: { label: 'Aprovada', tone: 'positive' },
  REJECTED: { label: 'Não aprovada', tone: 'critical' },
};

/** A situação de uma cadeira escolhida. O texto diz o estado; a cor só reforça. */
export const CourseSituation = ({ status }: { status: SignupStatus }) => (
  <StatusLabel tone={SITUATION[status].tone}>{SITUATION[status].label}</StatusLabel>
);

/** Só para ler: as cadeiras de uma pessoa, uma por linha, com a situação quando houver. */
export const CourseList = ({ courses }: { courses: (CourseOption & { status?: SignupStatus })[] }) => (
  <ul className="flex flex-col gap-3">
    {courses.map((course) => (
      <li key={course.key} className="flex flex-col gap-0.5">
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-body text-ink [overflow-wrap:anywhere]">{course.name}</span>
          {course.status && <CourseSituation status={course.status} />}
        </span>
        <span className="text-small text-ink-2">{courseDetails(course)}</span>
      </li>
    ))}
  </ul>
);
