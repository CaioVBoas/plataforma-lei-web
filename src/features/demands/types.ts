import type { Demand, Organization } from '@/domain/types';

export interface DemandDetail {
  demand: Demand;
  organization: Organization;
  /** O projeto do docente com esta demanda, o mais recente se houver mais de um. Pode já estar encerrado. */
  projectId?: string;
}
