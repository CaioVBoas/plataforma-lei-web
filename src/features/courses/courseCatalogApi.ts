import type { CourseOption } from '@/domain/courses';
import { api, mocksEnabled } from '@/lib/apiClient';
import * as server from '@/mocks/handlers/courseCatalog';
import { mockRequest } from '@/mocks/mockRequest';

export const getCourseOptions = (): Promise<CourseOption[]> =>
  mocksEnabled
    ? mockRequest(() => server.listOptions())
    : api.get<CourseOption[]>('/course-catalog/options').then((response) => response.data);
