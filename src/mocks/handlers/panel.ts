import { PANEL_LIMITS, panelAccess, panelChanges, PanelOutdatedError, panelProblems, panelValues, isDateField, PANEL_FIELDS, type PanelValues } from '@/domain/projectPanel';
import type { Party, Project, ProjectPanel } from '@/domain/types';
import { db, findOrThrow, NotFoundError, RuleError, type PanelRecord } from '../db';
import { withUsage } from './disciplines';

/** Combinado que ninguém mexeu ainda: o recorte vem da demanda. */
const recordOf = (project: Project): PanelRecord =>
  (db.panels[project.id] ??= {
    version: 1,
    scope: db.demands.find((demand) => demand.id === project.demandId)?.scopeNote ?? '',
    deliverables: '',
    requests: [],
    history: [],
  });

/** Cada portal só alcança os próprios projetos. */
const findProject = (id: string, side: Party) => {
  const project = findOrThrow(db.projects, id, 'Projeto não encontrado.');
  const access = panelAccess(project);
  if (!access || (side === 'organization' && project.organization.id !== db.orgAccount.organizationId)) {
    throw new NotFoundError('Projeto não encontrado.');
  }
  return { project, editable: access === 'edit' };
};

const dueAt = (project: Project, field: string) => project.milestones.find((milestone) => milestone.id === field)?.dueAt ?? '';

export const getPanel = (id: string, side: Party): ProjectPanel => {
  const { project, editable } = findProject(id, side);
  return {
    ...recordOf(project),
    editable,
    calendar: { kickoff: dueAt(project, 'kickoff'), midterm: dueAt(project, 'midterm'), final: dueAt(project, 'final') },
  };
};

const findEditable = (id: string, side: Party) => {
  const found = findProject(id, side);
  if (!found.editable) throw new RuleError('O projeto já foi registrado no SIGAA. O combinado não muda mais.');
  return found.project;
};

export const updatePanel = (id: string, side: Party, version: number, changes: Partial<PanelValues>): void => {
  const project = findEditable(id, side);
  const record = recordOf(project);
  if (version !== record.version) throw new PanelOutdatedError();

  const current = panelValues(getPanel(id, side));
  const done = new Set<string>(project.milestones.filter((milestone) => milestone.doneAt).map((milestone) => milestone.id));
  const changing = panelChanges(current, changes);
  const changed = PANEL_FIELDS.filter((field) => changing[field] !== undefined);
  const discipline = db.disciplines.find((candidate) => candidate.id === project.disciplineId);
  const endsAt = discipline && withUsage(discipline).dates?.endsAt;
  const semester = endsAt && project.semester === db.calendar.id ? { startsAt: db.calendar.startsAt, endsAt } : undefined;
  const problem = Object.values(panelProblems(current, changing, semester, done))[0];
  if (problem) throw new RuleError(problem);
  if (changed.length === 0) return;

  for (const field of changed) {
    const after = (changing[field] ?? '').trim();
    record.history.unshift({ id: `${project.id}-h${record.history.length + 1}`, at: db.calendar.today, side, field, before: current[field], after });
    if (isDateField(field)) {
      const milestone = project.milestones.find((candidate) => candidate.id === field);
      if (milestone) milestone.dueAt = after;
    } else {
      record[field] = after;
    }
  }
  record.version += 1;
};

export const requestAdjustment = (id: string, text: string): void => {
  const project = findEditable(id, 'organization');
  const note = text.trim();
  if (!note) throw new RuleError('Escreva o que precisa mudar.');
  if (note.length > PANEL_LIMITS.request) throw new RuleError(`O pedido passa de ${PANEL_LIMITS.request} caracteres.`);
  const { requests } = recordOf(project);
  requests.unshift({ id: `${project.id}-r${requests.length + 1}`, text: note, createdAt: db.calendar.today });
};

export const resolveRequest = (id: string, requestId: string): void => {
  const { requests } = recordOf(findEditable(id, 'teacher'));
  const request = findOrThrow(requests, requestId, 'Pedido não encontrado.');
  request.resolvedAt ??= db.calendar.today;
};
