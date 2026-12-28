import { useId } from 'react';
import { PROPOSAL_LIMITS } from '@/domain/projectLifecycle';
import { Field, Textarea } from './formControls';

/** O motivo de recusar ou desistir, opcional. `reader` é quem o lê na plataforma, quando alguém lê. */
export const ReasonField = ({ value, onChange, reader }: { value: string; onChange: (value: string) => void; reader?: string }) => {
  const id = useId();
  return (
    <Field label="Por quê? Não é obrigatório" htmlFor={id} hint={reader ? `${reader} vai ler o que você escrever aqui.` : 'Fica guardado junto da desistência.'}>
      <Textarea id={id} rows={3} maxLength={PROPOSAL_LIMITS.reason} value={value} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
};
