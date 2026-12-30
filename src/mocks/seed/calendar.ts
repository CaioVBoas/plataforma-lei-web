import type { SemesterCalendar } from '@/domain/types';

/**
 * Calendário acadêmico de 2026.2. A data de hoje fica fixa na quarta semana
 * de aula para que os prazos da demonstração façam sentido em qualquer dia.
 */
export const CALENDAR: SemesterCalendar = {
  id: '2026.2',
  startsAt: '2026-08-03',
  endsAt: '2026-12-04',
  linkDeadline: '2026-09-12',
  midtermAt: '2026-10-09',
  finalAt: '2026-11-27',
  today: '2026-08-24',
};

/** O mesmo semestre com as datas definidas em cada turma, para ver esse caso na demonstração. */
export const CALENDAR_WITHOUT_DATES: SemesterCalendar = { ...CALENDAR, endsAt: null, linkDeadline: null, midtermAt: null, finalAt: null };

/** Entrar com este e-mail troca o calendário da demonstração pelo sem datas. */
export const EMAIL_WITHOUT_DATES = 'sem.datas@cin.ufpe.br';
