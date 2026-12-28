import type { OrgAccountRecord } from '../db';

/** Quem entra no portal da organização na demonstração: o ponto focal do Hospital das Clínicas. */
export const ORG_ACCOUNT: OrgAccountRecord = {
  organizationId: 'hospital-das-clinicas',
  name: 'Renata Vasconcelos',
  email: 'renata.vasconcelos@exemplo.org.br',
  position: 'Coordenadora do núcleo de regulação',
  phone: '(81) 98765-4321',
  classLimit: 3,
};
