import type { OrgAccountRecord, OrganizationRecord } from '../db';

/**
 * Quem entra no portal da organização na demonstração: o ponto focal do Hospital
 * das Clínicas. Uma turma já ocupa um dos dois lugares e há duas propostas:
 * aceitando uma, o limite fecha.
 */
export const ORG_ACCOUNT: OrgAccountRecord = {
  organizationId: 'hospital-das-clinicas',
  name: 'Renata Vasconcelos',
  email: 'renata.vasconcelos@exemplo.org.br',
  position: 'Coordenadora do núcleo de regulação',
  phone: '(81) 98765-4321',
  classLimit: 2,
};

/** Cadastro anterior ao limite de turmas: entrar com este e-mail mostra a pergunta. */
export const ORG_WITHOUT_LIMIT: OrganizationRecord = {
  id: 'associacao-horta-do-bairro',
  name: 'Associação Horta do Bairro',
  type: 'Organização social',
  location: 'Várzea, Recife',
  about: '',
  audience: '',
  site: '',
  meetingCadence: '',
  onSiteVisit: '',
  history: [],
  contact: { focalName: 'Marcos Lima', focalRole: 'Coordenador', email: 'marcos.lima@exemplo.org.br', channel: 'E-mail' },
};

export const ORG_ACCOUNT_WITHOUT_LIMIT: OrgAccountRecord = {
  organizationId: ORG_WITHOUT_LIMIT.id,
  name: ORG_WITHOUT_LIMIT.contact.focalName,
  email: ORG_WITHOUT_LIMIT.contact.email,
  position: ORG_WITHOUT_LIMIT.contact.focalRole,
  phone: '',
  classLimit: null,
};
