import type { ClockTime, Discipline, IsoDate, SemesterCalendar } from './types';

const DAY_MS = 86_400_000;

/* As datas são lidas em UTC para que o fuso do navegador nunca mude o dia. */
const toTime = (date: IsoDate) => Date.parse(`${date}T00:00:00Z`);
const fromTime = (time: number): IsoDate => new Date(time).toISOString().slice(0, 10);

const REFERENCE_TIME_ZONE = 'America/Recife';

// `en-CA` formata como "2026-08-19".
const recifeDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: REFERENCE_TIME_ZONE });
const recifeTimeFormat = new Intl.DateTimeFormat('en-GB', { timeZone: REFERENCE_TIME_ZONE, hour: '2-digit', minute: '2-digit' });

/**
 * O dia, em Recife, de algo que aconteceu ("2026-08-20T00:30:00Z" foi dia 19).
 * Quem já vem só com o dia fica como está. Prazo não passa por aqui: é um dia,
 * e a API o manda à meia-noite UTC. Para ele, `dueDay`.
 */
export const recifeDay = (at: string): IsoDate => (at.length > 10 ? recifeDayFormat.format(new Date(at)) : at);

export const recifeTime = (at: Date): ClockTime => recifeTimeFormat.format(at);

/** O dia de um prazo, sem converter fuso. */
export const dueDay = (date: string): IsoDate => date.slice(0, 10);

export const addDays = (date: IsoDate, days: number): IsoDate => fromTime(toTime(date) + days * DAY_MS);

/** Dias de `from` até `to`. Negativo quando `to` já passou. */
export const daysBetween = (from: IsoDate, to: IsoDate) => Math.round((toTime(to) - toTime(from)) / DAY_MS);

export const earliest = (...dates: IsoDate[]): IsoDate => [...dates].sort()[0];

// Abreviação própria: a do Intl em pt-BR termina em ponto ("ago.") e colide com a pontuação da frase.
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "21 ago 2026". O único formato de data do portal; tempo relativo só entra como complemento. */
export const formatShortDate = (date: IsoDate) => {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

/** "hoje", "amanhã", "em 5 dias", "há 3 dias". */
export const formatRelativeDays = (from: IsoDate, to: IsoDate) => {
  const days = daysBetween(from, to);
  if (days === 0) return 'hoje';
  if (days === 1) return 'amanhã';
  if (days === -1) return 'ontem';
  return days > 0 ? `em ${days} dias` : `há ${-days} dias`;
};

/** Sem o fim do semestre no calendário, só há a semana atual. */
export const semesterWeek = ({ startsAt, endsAt, today }: SemesterCalendar) => {
  const total = endsAt ? Math.ceil(daysBetween(startsAt, endsAt) / 7) : undefined;
  const week = Math.max(0, Math.floor(daysBetween(startsAt, today) / 7) + 1);
  return { current: total ? Math.min(total, week) : week, total };
};

export const isLinkWindowOpen = ({ dates }: Pick<Discipline, 'dates'>, today: IsoDate) => dates !== null && daysBetween(today, dates.linkDeadline) >= 0;

/** O último prazo, só quando há turma e o de todas já passou. */
export const closedWindowSince = (turmas: Pick<Discipline, 'dates'>[], today: IsoDate): IsoDate | undefined => {
  const passed = turmas.flatMap(({ dates }) => (dates && daysBetween(today, dates.linkDeadline) < 0 ? [dates.linkDeadline] : []));
  return passed.length > 0 && passed.length === turmas.length ? passed.sort()[passed.length - 1] : undefined;
};
