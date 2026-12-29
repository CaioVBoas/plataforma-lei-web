import type { AccountCourse } from '@/domain/types';

/** A escolha começa com as cadeiras que ainda contam: as recusadas não vêm marcadas. */
export const startingKeys = (courses: AccountCourse[]) => courses.filter((course) => course.status !== 'REJECTED').map((course) => course.key);

/** As aprovadas ficam fixas na escolha: não saem nem mudam pela edição. */
export const approvedKeys = (courses: AccountCourse[]) => courses.filter((course) => course.status === 'APPROVED').map((course) => course.key);
