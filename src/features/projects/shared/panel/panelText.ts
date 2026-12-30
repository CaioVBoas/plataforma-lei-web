import { dueDay, formatShortDate, recifeDay } from '@/domain/calendar';
import { isDateField } from '@/domain/projectPanel';
import type { IsoDate, PanelField, Party } from '@/domain/types';

export const panelDay = (at: IsoDate) => formatShortDate(recifeDay(at));

export const panelValueText = (field: PanelField, value: string) => {
  if (!value) return 'Ainda não preenchido';
  return isDateField(field) ? formatShortDate(dueDay(value)) : value;
};

/** Quem mudou, dito para quem lê. A organização é sempre "vocês" no portal dela. */
export const sideName = (side: Party, reader: Party) => {
  if (side === 'organization') return reader === 'organization' ? 'Vocês' : 'A organização';
  return 'O docente';
};
