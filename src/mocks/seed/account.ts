import type { Account } from '@/domain/types';
import { COURSE_CATALOG } from './courseCatalog';

export const ACCOUNT: Account = {
  name: 'Paola Accioly',
  email: 'paola.accioly@ufpe.br',
  department: 'Centro de Informática',
  phone: '(81) 99876-1234',
  tutorialSeen: false,
  signupStatus: 'APPROVED',
  courses: COURSE_CATALOG.filter((course) => ['banco-dados', 'etica-sociedade', 'redes-computadores'].includes(course.key)).map((course) => ({ ...course, status: 'APPROVED' as const })),
};
