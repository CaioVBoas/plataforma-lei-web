import { CLASS_LABELS } from '@/content/glossary';
import { isOngoing } from '@/domain/projectLifecycle';
import { classDateProblem, effectiveDates } from '@/domain/classDates';
import type { ClassDates } from '@/domain/types';
import type { DisciplineInput, DisciplineWithUsage, NewClassInput } from '@/features/disciplines/types';
import { db, findOrThrow, RuleError, type DisciplineRecord } from '../db';
import { SKILL_CATALOG } from '../seed/disciplines';

const NOT_FOUND = CLASS_LABELS.classNotFound;

export const withUsage = (record: DisciplineRecord): DisciplineWithUsage => {
  const isCurrent = record.semester === db.calendar.id;
  return {
    ...record,
    // O calendário só vale para as turmas do próprio semestre.
    dates: effectiveDates(record.dates, isCurrent ? db.calendar : undefined),
    activeProjects: db.projects.filter((project) => project.disciplineId === record.id && isOngoing(project)).length,
    isCurrent,
  };
};

export const listDisciplines = (): DisciplineWithUsage[] => db.disciplines.map(withUsage);

export const getDiscipline = (id: string) => withUsage(findOrThrow(db.disciplines, id, NOT_FOUND));

const checkSize = (students: number, teamSize: number) => {
  if (students < 1) throw new RuleError('A turma precisa ter ao menos um estudante.');
  if (teamSize < 1 || teamSize > students) throw new RuleError('O tamanho da equipe precisa caber na turma.');
};

const checkDates = (dates: ClassDates, previousLinkDeadline?: string) => {
  const problem = classDateProblem(dates, db.calendar, previousLinkDeadline);
  if (problem) throw new RuleError(problem.message);
};

export const createDiscipline = ({ courseKey, students, dates }: NewClassInput): DisciplineWithUsage => {
  const course = db.account.courses?.find((candidate) => candidate.key === courseKey && candidate.status === 'APPROVED');
  if (!course) throw new RuleError('Escolha uma das suas cadeiras aprovadas.');
  const teamSize = Math.min(5, students);
  checkSize(students, teamSize);
  checkDates(dates);
  const current = db.disciplines.filter((discipline) => discipline.semester === db.calendar.id);
  if (current.some((discipline) => discipline.courseKey === courseKey)) throw new RuleError('Você já tem uma turma desta cadeira neste semestre.');
  if (course.code && current.some((discipline) => discipline.code === course.code)) throw new RuleError('Você já tem uma turma desta cadeira neste semestre.');

  const discipline: DisciplineRecord = {
    id: `${courseKey}-${Date.now()}`,
    courseKey,
    name: course.name,
    code: course.code ?? '',
    semester: db.calendar.id,
    dates,
    // O catálogo da demonstração não tem períodos; sem eles, a turma fica no meio do curso.
    level: 'intermediate',
    students,
    teamSize,
    skills: [],
    coTeachers: [],
  };
  db.disciplines.unshift(discipline);
  return withUsage(discipline);
};

export const updateDiscipline = (id: string, { dates, ...input }: DisciplineInput): DisciplineWithUsage => {
  const discipline = findOrThrow(db.disciplines, id, NOT_FOUND);
  if (discipline.courseKey && (input.name !== undefined || input.code !== undefined)) {
    throw new RuleError('Nome e código vêm do catálogo e não mudam.');
  }
  if (input.name !== undefined && !input.name.trim()) throw new RuleError('Informe o nome da turma.');
  checkSize(input.students, input.teamSize);
  if (dates && discipline.semester !== db.calendar.id) throw new RuleError('As datas só mudam em turma do semestre vigente.');
  if (dates) checkDates(dates, withUsage(discipline).dates?.linkDeadline);
  Object.assign(discipline, input, dates && { dates });
  // A turma mudou: a sugestão fica pendente e vale a regra por competências.
  Object.entries(db.matches).forEach(([demandId, match]) => match.disciplineId === id && delete db.matches[demandId]);
  return withUsage(discipline);
};

export const removeDiscipline = (id: string) => {
  findOrThrow(db.disciplines, id, NOT_FOUND);
  if (db.projects.some((project) => project.disciplineId === id)) {
    throw new RuleError('Esta turma tem projetos. Ela fica guardada com o histórico deles.');
  }
  db.disciplines = db.disciplines.filter((discipline) => discipline.id !== id);
};

const INSTITUTIONAL_EMAIL = /@(cin\.)?ufpe\.br$/i;

/** Quem divide a disciplina entra pelo e-mail institucional e passa a ver os projetos dela. */
export const inviteCoTeacher = (id: string, email: string): DisciplineWithUsage => {
  const discipline = findOrThrow(db.disciplines, id, NOT_FOUND);
  // Regra 13: só a disciplina do semestre atual aceita convite, mesmo que a chamada não venha da tela.
  if (discipline.semester !== db.calendar.id) throw new RuleError(`Só turmas de ${db.calendar.id} aceitam convite.`);
  const normalized = email.trim().toLowerCase();
  if (!INSTITUTIONAL_EMAIL.test(normalized)) throw new RuleError('Use o e-mail @ufpe.br ou @cin.ufpe.br do colega.');
  if (normalized === db.account.email) throw new RuleError('Você já é docente desta turma.');
  if (discipline.coTeachers.some((teacher) => teacher.email === normalized)) throw new RuleError('Este colega já está na turma.');
  discipline.coTeachers.push({ email: normalized });
  return withUsage(discipline);
};

export const removeCoTeacher = (id: string, email: string): DisciplineWithUsage => {
  const discipline = findOrThrow(db.disciplines, id, NOT_FOUND);
  discipline.coTeachers = discipline.coTeachers.filter((teacher) => teacher.email !== email);
  return withUsage(discipline);
};

export const listSkillCatalog = () => SKILL_CATALOG;
