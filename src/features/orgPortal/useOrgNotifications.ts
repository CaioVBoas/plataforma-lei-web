import { useMemo } from 'react';
import { useCalendar } from '@/features/calendar/useCalendar';
import { buildOrgNotifications } from './utils/orgNotifications';
import { useOrgDemands, useOrgProjects } from './useOrgPortal';

/** Avisos da organização, derivados das demandas e dos projetos dela. Alimenta o sino e a página de avisos. */
export const useOrgNotifications = () => {
  const demandsQuery = useOrgDemands();
  const projectsQuery = useOrgProjects();
  const calendarQuery = useCalendar();
  const demands = demandsQuery.data;
  const projects = projectsQuery.data;
  const calendar = calendarQuery.data;

  const notifications = useMemo(
    () => (demands && projects && calendar ? buildOrgNotifications(demands, projects, calendar.today) : undefined),
    [demands, projects, calendar],
  );

  return {
    notifications,
    queries: [demandsQuery, projectsQuery, calendarQuery],
    pending: notifications?.filter((item) => item.actionable).length ?? 0,
  };
};
