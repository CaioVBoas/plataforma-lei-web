import type { Demand, Organization } from '@/domain/types';

export interface DemandDetail {
  demand: Demand;
  organization: Organization;
}
