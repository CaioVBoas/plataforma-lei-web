import { formatShortDate } from './calendar';
import type { ClassDates, PanelField, Project, ProjectPanel, SemesterCalendar } from './types';

export const PANEL_LIMITS = { scope: 2000, deliverables: 2000, request: 1000 };

export const DATE_FIELDS = ['kickoff', 'midterm', 'final'] as const;
export type DateField = (typeof DATE_FIELDS)[number];

export const PANEL_FIELDS: PanelField[] = ['scope', 'deliverables', ...DATE_FIELDS];

export const PANEL_FIELD_LABELS: Record<PanelField, string> = {
  scope: 'O que entra neste semestre',
  deliverables: 'O que a turma vai entregar',
  kickoff: 'Reunião de abertura',
  midterm: 'Entrega parcial',
  final: 'Entrega final',
};

export const isDateField = (field: PanelField): field is DateField => (DATE_FIELDS as readonly PanelField[]).includes(field);

/** O combinado existe a partir do aceite: se edita na negociação e vira leitura com o registro. */
export const panelAccess = ({ stage }: Pick<Project, 'stage'>): 'edit' | 'read' | undefined => {
  if (stage === 'negotiating') return 'edit';
  return stage === 'registered' ? 'read' : undefined;
};

export type PanelValues = Record<PanelField, string>;

export const panelValues = ({ scope, deliverables, calendar }: ProjectPanel): PanelValues => ({ scope, deliverables, ...calendar });

/** Só o que ficou diferente de `base`. Espaço nas pontas não é mudança: a API apara. */
export const panelChanges = (base: PanelValues, edits: Partial<PanelValues>): Partial<PanelValues> =>
  Object.fromEntries(PANEL_FIELDS.filter((field) => edits[field] !== undefined && edits[field].trim() !== base[field].trim()).map((field) => [field, edits[field]]));

export type SemesterRange = Pick<SemesterCalendar, 'startsAt'> & Pick<ClassDates, 'endsAt'>;

/**
 * O que impede salvar. Só se cobra o que a pessoa está mudando: uma data antiga
 * fora do lugar não trava a mudança de um texto. Etapa feita não muda de data.
 * Sem o fim do semestre da turma, o limite do semestre fica com a API.
 */
export const panelProblems = (
  base: PanelValues,
  changes: Partial<PanelValues>,
  semester: SemesterRange | undefined,
  done: ReadonlySet<string>,
) => {
  const problems: Partial<PanelValues> = {};
  const values = { ...base, ...changes };
  for (const field of ['scope', 'deliverables'] as const) {
    if ((changes[field]?.length ?? 0) > PANEL_LIMITS[field]) problems[field] = `O texto passa de ${PANEL_LIMITS[field]} caracteres.`;
  }
  DATE_FIELDS.forEach((field, index) => {
    const date = changes[field];
    if (date === undefined) return;
    if (done.has(field)) problems[field] = 'Essa etapa já aconteceu e a data não muda mais.';
    else if (!date) problems[field] = 'Escolha uma data.';
    else if (semester && (date < semester.startsAt || date > semester.endsAt)) {
      problems[field] = `Use uma data do semestre: de ${formatShortDate(semester.startsAt)} a ${formatShortDate(semester.endsAt)}.`;
    } else {
      const earlier = DATE_FIELDS[index - 1];
      const later = DATE_FIELDS[index + 1];
      if (earlier && date < values[earlier]) problems[field] = `Não pode ser antes da ${PANEL_FIELD_LABELS[earlier].toLowerCase()}.`;
      else if (later && date > values[later]) problems[field] = `Não pode ser depois da ${PANEL_FIELD_LABELS[later].toLowerCase()}.`;
    }
  });
  return problems;
};

/** A gravação partiu de uma versão antiga: o outro lado mudou antes. */
export class PanelOutdatedError extends Error {
  constructor() {
    super('O combinado mudou enquanto você escrevia. Nada foi salvo.');
    this.name = 'PanelOutdatedError';
  }
}
