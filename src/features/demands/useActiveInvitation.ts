import { activeInvitation } from '@/domain/matching';
import type { Demand } from '@/domain/types';
import { useCurrentDisciplines } from '@/features/disciplines/useDisciplines';

/** A indicação que os cartões mostram, pela regra de `activeInvitation`. */
export const useActiveInvitation = (demand: Demand) => {
  const { data: disciplines = [] } = useCurrentDisciplines();
  return activeInvitation(demand, disciplines);
};
