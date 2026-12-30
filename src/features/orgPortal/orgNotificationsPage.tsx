import { EmptyState } from '@/components/ui/emptyState';
import { NotificationsView } from '@/features/notifications/notificationsPage';
import { SubmitDemandLink } from './components/submitDemandLink';
import { useOrgNotifications } from './useOrgNotifications';

export const OrgNotificationsPage = () => {
  const { notifications, queries } = useOrgNotifications();
  return (
    <NotificationsView
      notifications={notifications}
      queries={queries}
      empty={
        <EmptyState
          title="Nenhum aviso"
          description="Perguntas de docentes, respostas da análise e as etapas dos projetos aparecem aqui."
          action={<SubmitDemandLink />}
        />
      }
    />
  );
};
