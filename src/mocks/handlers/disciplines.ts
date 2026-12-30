import { CLASS_LABELS } from '@/content/glossary';
import { isOngoing } from '@/domain/projectLifecycle';
import type { Discipline } from '@/domain/types';
import type { DisciplineInput, DisciplineWithUsage } from '@/features/disciplines/types';
import { normalizeText } from '@/utils/format';
import { db, findOrThrow, RuleError } from '../db';
import { SKILL_CATALOG } from '../seed/disciplines';

const NOT_FOUND = CLASS_LABELS.classNotFound;

export const withUsage = (discipline: Discipline): DisciplineWithUsage => ({
  ...discipline,
  activeProjects: db.projects.filter((project) => project.disciplineId === discipline.id && isOngoing(project)).length,
  isCurrent: discipline.semester === db.calendar.id,
});

export const listDisciplines = (): DisciplineWithUsage[] => db.disciplines.map(withUsage);

export const getDiscipline = (id: string) => withUsage(findOrThrow(db.disciplines, id, NOT_FOUND));

const validate = (input: DisciplineInput) => {
  if (!input.name.trim()) throw new RuleError('Informe o nome da turma.');
  if (input.students < 1) throw new RuleError('A turma precisa ter ao menos um estudante.');
  if (input.teamSize < 1 || input.teamSize > input.students) throw new RuleError('O tamanho da equipe precisa caber na turma.');
};

const slugOf = (name: string) =>
  normalizeText(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const createDiscipline = (input: DisciplineInput): DisciplineWithUsage => {
  validate(input);
  const discipline: Discipline = { ...input, id: `${slugOf(input.name)}-${Date.now()}`, semester: db.calendar.id, coTeachers: [] };
  db.disciplines.unshift(discipline);
  return withUsage(discipline);
};

export const updateDiscipline = (id: string, input: DisciplineInput): DisciplineWithUsage => {
  const discipline = findOrThrow(db.disciplines, id, NOT_FOUND);
  validate(input);
  Object.assign(discipline, input);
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
