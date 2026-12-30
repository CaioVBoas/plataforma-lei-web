import { matchDiscipline } from '@/domain/matching';
import type { Demand, Discipline } from '@/domain/types';

/** Demandas livres do cardápio com que a turma combina: as que ela pode receber agora. */
export const matchingDemands = <D extends Discipline>(menu: Demand[], discipline: D) =>
  menu
    .filter((demand) => demand.status === 'open')
    .map((demand) => ({ demand, match: matchDiscipline(demand, discipline) }))
    .filter(({ match }) => match.fits);
