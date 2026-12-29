import { formatShortDate } from '@/domain/calendar';
import { isDateField } from '@/domain/projectPanel';
import type { IsoDate, PanelField, Party } from '@/domain/types';

/** A API pode mandar data e hora: o dia que vale é o do relógio de quem lê. */
export const panelDay = (at: IsoDate) => formatShortDate(at.length > 10 ? new Date(at).toLocaleDateString('en-CA') : at);

export const panelValueText = (field: PanelField, value: string) => {
  if (!value) return 'Ainda não preenchido';
  return isDateField(field) ? formatShortDate(value.slice(0, 10)) : value;
};

/** Quem mudou, dito para quem lê. A organização é sempre "vocês" no portal dela. */
export const sideName = (side: Party, reader: Party) => {
  if (side === 'organization') return reader === 'organization' ? 'Vocês' : 'A organização';
  return 'O docente';
};
