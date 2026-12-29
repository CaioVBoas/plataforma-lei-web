import { useId, useState } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/formControls';
import { CheckIcon, ChatIcon } from '@/components/ui/icons';
import { PANEL_LIMITS } from '@/domain/projectPanel';
import type { AdjustmentRequest, Party } from '@/domain/types';
import { useRequestAdjustment, useResolveRequest } from '../hooks/useProjectPanel';
import { panelDay } from './panelText';

const NewRequest = ({ projectId }: { projectId: string }) => {
  const id = useId();
  const toast = useToast();
  const request = useRequestAdjustment(projectId);
  const [text, setText] = useState('');

  return (
    <form
      className="mt-4"
      onSubmit={(event) => {
        event.preventDefault();
        request.mutate(text, {
          onSuccess: () => {
            setText('');
            toast.show('Pedido enviado.');
          },
        });
      }}
    >
      <Field label="Pedir um ajuste" htmlFor={id} hint="O docente vê o pedido na plataforma e marca quando resolver.">
        <Textarea id={id} rows={3} disabled={request.isPending} maxLength={PANEL_LIMITS.request} value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <Button variant="secondary" size="xl" type="submit" className="mt-3" disabled={!text.trim() || request.isPending}>
        <ChatIcon size={20} />
        {request.isPending ? 'Enviando' : 'Enviar pedido'}
      </Button>
    </form>
  );
};

interface AdjustmentRequestsProps {
  side: Party;
  projectId: string;
  requests: AdjustmentRequest[];
  editable: boolean;
  /** A organização saiu da plataforma: o pedido em aberto não tem mais quem o acompanhe. */
  organizationDeparted?: boolean;
}

export const AdjustmentRequests = ({ side, projectId, requests, editable, organizationDeparted }: AdjustmentRequestsProps) => {
  const resolve = useResolveRequest(projectId);
  // Quem não pode pedir e não tem pedido nenhum não precisa da seção.
  if (requests.length === 0 && !(side === 'organization' && editable)) return null;
  // Os em aberto primeiro: são os que pedem alguma coisa.
  const ordered = [...requests].sort((a, b) => Number(Boolean(a.resolvedAt)) - Number(Boolean(b.resolvedAt)));

  return (
    <section className="mt-8">
      <h3 className="mb-3 text-h4 text-ink">Pedidos de ajuste</h3>
      <ul className="flex flex-col gap-3">
        {ordered.map((request) => (
          <li key={request.id} className="rounded-lg border border-line p-4">
            <p className={!request.resolvedAt && editable && !organizationDeparted ? 'text-small font-semibold text-caution' : 'text-small font-semibold text-ink-3'}>
              {request.resolvedAt ? `Resolvido em ${panelDay(request.resolvedAt)}` : editable && !organizationDeparted ? 'Esperando o docente' : 'Ficou sem resolver'} · pedido em{' '}
              {panelDay(request.createdAt)}
            </p>
            <p className="mt-1 text-body whitespace-pre-line text-ink">{request.text}</p>
            {side === 'teacher' && editable && !request.resolvedAt && (
              <Button variant="secondary" size="sm" className="mt-3" disabled={resolve.isPending} onClick={() => resolve.mutate(request.id)}>
                <CheckIcon size={16} />
                Marcar como resolvido
              </Button>
            )}
          </li>
        ))}
      </ul>
      {side === 'organization' && editable && <NewRequest projectId={projectId} />}
    </section>
  );
};
