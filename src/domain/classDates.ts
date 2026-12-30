import { formatShortDate } from './calendar';
import type { ClassDates, IsoDate, SemesterCalendar } from './types';

export const CLASS_DATE_FIELDS = ['linkDeadline', 'midtermAt', 'finalAt', 'endsAt'] as const satisfies readonly (keyof ClassDates)[];

export const CLASS_DATE_LABELS: Record<keyof ClassDates, string> = {
  linkDeadline: 'Prazo do SIGAA',
  midtermAt: 'Entrega parcial',
  finalAt: 'Entrega final',
  endsAt: 'Fim do semestre',
};

export const EMPTY_CLASS_DATES: ClassDates = { linkDeadline: '', midtermAt: '', finalAt: '', endsAt: '' };

/** As datas que valem para a turma: as dela e, onde faltar, as do calendário do semestre. Faltando alguma, nenhuma vale. */
export const effectiveDates = (own: ClassDates | undefined, calendar?: SemesterCalendar): ClassDates | null => {
  const entries = CLASS_DATE_FIELDS.map((field) => [field, own?.[field] || calendar?.[field]] as const);
  return entries.every(([, date]) => date) ? (Object.fromEntries(entries) as unknown as ClassDates) : null;
};

/**
 * A primeira data errada, na ordem dos campos. `previousLinkDeadline` é o prazo que a turma
 * já tinha: prazo vencido só é recusado quando é novo.
 */
export const classDateProblem = (
  dates: ClassDates,
  { startsAt, today }: Pick<SemesterCalendar, 'startsAt' | 'today'>,
  previousLinkDeadline?: IsoDate,
): { field: keyof ClassDates; message: string } | undefined => {
  const missing = CLASS_DATE_FIELDS.find((field) => !dates[field]);
  if (missing) return { field: missing, message: `Informe a data: ${CLASS_DATE_LABELS[missing].toLowerCase()}.` };

  const { linkDeadline, midtermAt, finalAt, endsAt } = dates;
  const limit = `${Number(startsAt.slice(0, 4)) + 1}${startsAt.slice(4)}`;
  if (linkDeadline < startsAt) {
    return { field: 'linkDeadline', message: `O prazo do SIGAA não pode ser antes do início do semestre, em ${formatShortDate(startsAt)}.` };
  }
  if (linkDeadline !== previousLinkDeadline && linkDeadline < today) return { field: 'linkDeadline', message: 'O prazo do SIGAA não pode ser antes de hoje.' };
  if (midtermAt < linkDeadline) return { field: 'midtermAt', message: 'A entrega parcial não pode ser antes do prazo do SIGAA.' };
  if (finalAt < midtermAt) return { field: 'finalAt', message: 'A entrega final não pode ser antes da entrega parcial.' };
  if (endsAt < finalAt) return { field: 'endsAt', message: 'O fim do semestre não pode ser antes da entrega final.' };
  if (endsAt > limit) return { field: 'endsAt', message: `O fim do semestre não pode passar de um ano depois do início, em ${formatShortDate(limit)}.` };
  return undefined;
};
