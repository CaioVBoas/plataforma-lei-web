import type { OrganizationHistoryEntry } from '@/domain/types';
import { ADOPTION_FROM_API, type ApiAdoption } from '@/features/projects/shared/api/projectsContract';
import { api, mocksEnabled } from '@/lib/apiClient';
import * as server from '@/mocks/handlers/organizations';
import { mockRequest } from '@/mocks/mockRequest';
import type { OrganizationDetail, OrganizationSummary } from './types';

export const getOrganizations = () =>
  mocksEnabled
    ? mockRequest(() => server.listOrganizations())
    : api.get<OrganizationSummary[]>('/organizations').then((response) => response.data);

type ApiHistoryEntry = Omit<OrganizationHistoryEntry, 'adoption'> & { outcomeAdoption?: ApiAdoption | null };

const historyEntry = ({ outcomeAdoption, ...entry }: ApiHistoryEntry): OrganizationHistoryEntry => ({
  ...entry,
  ...(outcomeAdoption && { adoption: ADOPTION_FROM_API[outcomeAdoption] }),
});

/** O `contact` só vem quando o docente tem projeto com a organização: a API decide (regra 6). */
export const getOrganization = (id: string) =>
  mocksEnabled
    ? mockRequest(() => server.getOrganization(id))
    : api.get<OrganizationDetail>(`/organizations/${id}`).then(({ data }) => ({
        ...data,
        organization: { ...data.organization, history: data.organization.history.map(historyEntry) },
      }));
