import { useMemo } from 'react';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useMenu } from '@/features/demands/useDemands';
import { useCurrentDisciplines } from '@/features/disciplines/useDisciplines';
import { useAgenda } from '@/features/projects/shared/hooks/useAgenda';
import { buildNotifications } from './buildNotifications';

/** Avisos derivados do cardápio, dos projetos e do calendário. Alimenta o sino e a página de avisos. */
export const useNotifications = () => {
  const { agenda, queries: agendaQueries } = useAgenda();
  const menuQuery = useMenu();
  const calendarQuery = useCalendar();
  const menu = menuQuery.data;
  const calendar = calendarQuery.data;
  const disciplinesQuery = useCurrentDisciplines();
  const disciplines = disciplinesQuery.data;

  const notifications = useMemo(
    () => (agenda && menu && calendar && disciplines ? buildNotifications(agenda, menu, disciplines, calendar.today) : undefined),
    [agenda, menu, calendar, disciplines],
  );

  return {
    notifications,
    queries: [...agendaQueries, menuQuery, disciplinesQuery],
    /** O único contador do portal: quanta coisa pede decisão agora. */
    pending: notifications?.filter((item) => item.actionable).length ?? 0,
  };
};
