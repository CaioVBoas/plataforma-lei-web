import { useMutation, useQuery } from '@tanstack/react-query';
import { useToast } from '@/components/feedback/toastContext';
import type { Party } from '@/domain/types';
import { useInvalidateQueries } from '@/hooks/useInvalidateQueries';
import { queryKeys } from '@/lib/queryKeys';
import * as panelApi from '../api/panelApi';

/** Sob a chave do projeto: o que muda o projeto relê o combinado junto. */
const panelKey = (side: Party, id: string) => [...(side === 'organization' ? queryKeys.orgProject(id) : queryKeys.project(id)), 'panel'];

export const useProjectPanel = (side: Party, id: string, enabled = true) =>
  useQuery({ queryKey: panelKey(side, id), queryFn: () => panelApi.getPanel(side, id), enabled });

/** As datas do combinado são os prazos das etapas: o projeto e as listas são relidos junto. */
const useRereadProject = (side: Party) => {
  const invalidate = useInvalidateQueries();
  return () => invalidate([side === 'organization' ? queryKeys.org : queryKeys.projects]);
};

export const useUpdatePanel = (side: Party, id: string) => {
  const reread = useRereadProject(side);
  return useMutation({ mutationFn: (update: panelApi.PanelUpdate) => panelApi.updatePanel(side, id, update), onSuccess: reread });
};

/** Recusa do servidor num pedido: o registro pode ter travado o combinado. Relê e avisa, mesmo que o botão suma. */
const useRequestMutation = <Input,>(side: Party, mutationFn: (input: Input) => Promise<void>) => {
  const reread = useRereadProject(side);
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: reread,
    onError: (error) => {
      toast.show(error.message);
      void reread();
    },
  });
};

export const useRequestAdjustment = (id: string) => useRequestMutation('organization', (text: string) => panelApi.requestAdjustment(id, text));

export const useResolveRequest = (id: string) => useRequestMutation('teacher', (requestId: string) => panelApi.resolveRequest(id, requestId));
