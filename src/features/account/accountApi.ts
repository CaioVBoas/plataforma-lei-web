import type { Account } from '@/domain/types';
import { api, mocksEnabled } from '@/lib/apiClient';
import * as server from '@/mocks/handlers/account';
import { mockRequest } from '@/mocks/mockRequest';

export const getAccount = () =>
  mocksEnabled
    ? mockRequest(() => server.getAccount())
    : api.get<Account>('/account/me').then((response) => response.data);

export const updateAccount = (patch: Partial<Omit<Account, 'email' | 'signupStatus' | 'courses'>>) =>
  mocksEnabled
    ? mockRequest(() => server.updateAccount(patch))
    : api.patch<Account>('/account/me', patch).then((response) => response.data);

/** A lista é a escolha completa; as cadeiras já aprovadas não saem por ela. */
export const updateCourses = (courseKeys: string[]) =>
  mocksEnabled
    ? mockRequest(() => server.updateCourses(courseKeys))
    : api.put<Account>('/account/me/courses', { courseKeys }).then((response) => response.data);
