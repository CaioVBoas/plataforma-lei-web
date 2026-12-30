import { api, mocksEnabled } from '@/lib/apiClient';
import * as server from '@/mocks/handlers/terms';
import { mockRequest } from '@/mocks/mockRequest';

export const getTerms = () =>
  mocksEnabled ? mockRequest(() => server.getTerms()) : api.get<{ version: string }>('/terms').then((response) => response.data);
