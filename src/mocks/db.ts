import type { ClassDates, Demand, Discipline, OrgAccount, Organization, OrganizationContact, ProjectPanel } from '@/domain/types';
import { ACCOUNT } from './seed/account';
import { CALENDAR } from './seed/calendar';
import { DEMANDS } from './seed/demands';
import { DISCIPLINES } from './seed/disciplines';
import { MATCHES } from './seed/matches';
import { ORG_ACCOUNT, ORG_ACCOUNT_WITHOUT_LIMIT } from './seed/orgAccount';
import { ORGANIZATIONS } from './seed/organizations';
import { PANELS } from './seed/panels';
import { PROJECTS } from './seed/projects';
import { SUBMISSIONS } from './seed/submissions';

/** O backend guarda o contato junto da organização, mas só o entrega a quem tem projeto com ela. */
export type OrganizationRecord = Organization & { contact: OrganizationContact };

/**
 * A demanda como fica guardada: se está no cardápio e a proposta de quem lê são
 * calculadas na saída. `takenByColleague` é a turma de um colega, que a
 * demonstração não traz como projeto.
 */
export type DemandRecord = Omit<Demand, 'status' | 'myProposal' | 'match'> & { takenByColleague?: boolean };

/** A turma guarda só as datas informadas nela; as que valem são calculadas na saída. */
export type DisciplineRecord = Omit<Discipline, 'dates'> & { dates?: ClassDates };

/** As datas do combinado são os prazos das etapas e não se guardam duas vezes. */
export type PanelRecord = Omit<ProjectPanel, 'calendar' | 'editable'>;

/** A conta guarda o limite de turmas, mas a API só conta à tela se ele já existe. Nulo: ainda não respondeu. */
export type OrgAccountRecord = Omit<OrgAccount, 'classLimitDefined'> & { classLimit: number | null };

/**
 * Estado mutável do backend simulado. Vive só na memória da aba: recarregar a
 * página volta tudo ao cenário de demonstração.
 */
export const db = {
  calendar: structuredClone(CALENDAR),
  account: structuredClone(ACCOUNT),
  organizations: structuredClone(ORGANIZATIONS),
  demands: structuredClone(DEMANDS),
  /** Sugestão automática por demanda, para a docente da demonstração. */
  matches: structuredClone(MATCHES),
  disciplines: structuredClone(DISCIPLINES),
  projects: structuredClone(PROJECTS),
  panels: structuredClone(PANELS),
  /** Quem está no portal da organização. */
  orgAccount: structuredClone(ORG_ACCOUNT),
  /** A outra conta de demonstração, fora de uso. Entrar com o e-mail dela troca as duas. */
  spareOrgAccount: structuredClone(ORG_ACCOUNT_WITHOUT_LIMIT),
  /** Pedidos das organizações que ainda não entraram no cardápio. */
  submissions: structuredClone(SUBMISSIONS),
  /** Organizações que excluíram a conta: as demandas delas não voltam ao cardápio. */
  departedOrganizations: [] as string[],
  /**
   * Senha e exclusão de conta de cada portal. Na demonstração qualquer senha
   * entra, até alguém trocar a senha: daí só a nova serve. Conta excluída não
   * entra mais com aquele e-mail.
   */
  access: {
    docente: { password: null as string | null, deletedEmail: null as string | null },
    organizacao: { password: null as string | null, deletedEmail: null as string | null },
  },
  /** Códigos de confirmação enviados por e-mail (cadastro e nova senha), por finalidade, perfil e e-mail. */
  codes: {} as Record<string, { code: string; sentAt: number; expiresAt: number; attempts: number }>,
};

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

/** Violação de regra de negócio. A mensagem vai direto para a tela, então é escrita para o docente. */
export class RuleError extends Error {
  /** `code` é o mesmo que a API manda no corpo do erro, para quem precisa reagir à recusa sem ler o texto. */
  /** O mesmo que a API manda no corpo do erro, para reagir à recusa sem ler o texto. */
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'RuleError';
    this.code = code;
  }
}

export const findOrThrow = <Item extends { id: string }>(items: Item[], id: string, notFoundMessage: string) => {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new NotFoundError(notFoundMessage);
  return item;
};
