import { isAxiosError } from 'axios';
import { DATE_FIELDS, PanelOutdatedError, type PanelValues } from '@/domain/projectPanel';
import type { Party, ProjectPanel } from '@/domain/types';
import { api, mocksEnabled } from '@/lib/apiClient';
import * as server from '@/mocks/handlers/panel';
import { mockRequest } from '@/mocks/mockRequest';

export interface PanelUpdate {
  version: number;
  changes: Partial<PanelValues>;
}

const basePath = (side: Party, id: string) => `${side === 'organization' ? '/org-portal' : ''}/projects/${id}/panel`;

export const getPanel = (side: Party, id: string) =>
  mocksEnabled ? mockRequest(() => server.getPanel(id, side)) : api.get<ProjectPanel>(basePath(side, id)).then((response) => response.data);

/** Vão só os campos que mudaram; as datas, agrupadas em `calendar`. */
export const updatePanel = async (side: Party, id: string, { version, changes }: PanelUpdate): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.updatePanel(id, side, version, changes));
  const { kickoff: _kickoff, midterm: _midterm, final: _final, ...texts } = changes;
  const dates = Object.fromEntries(DATE_FIELDS.filter((field) => changes[field] !== undefined).map((field) => [field, changes[field]]));
  try {
    await api.patch(basePath(side, id), { version, ...texts, ...(Object.keys(dates).length > 0 && { calendar: dates }) });
  } catch (error) {
    if (isAxiosError(error) && error.response?.data?.code === 'PANEL_OUTDATED') throw new PanelOutdatedError();
    throw error;
  }
};

export const requestAdjustment = async (id: string, text: string): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.requestAdjustment(id, text));
  await api.post(`${basePath('organization', id)}/requests`, { text: text.trim() });
};

export const resolveRequest = async (id: string, requestId: string): Promise<void> => {
  if (mocksEnabled) return mockRequest(() => server.resolveRequest(id, requestId));
  await api.post(`${basePath('teacher', id)}/requests/${requestId}/resolve`);
};
