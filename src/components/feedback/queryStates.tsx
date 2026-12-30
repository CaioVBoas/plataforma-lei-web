import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Mascot } from '@/components/ui/mascot';
import { UndoIcon } from '@/components/ui/icons';

export const LoadingState = ({ label = 'Carregando' }: { label?: string }) => (
  <div role="status" className="flex items-center justify-center gap-2.5 py-24 text-small text-ink-3">
    <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-fill-strong border-t-ink-3" />
    {label}
  </div>
);

interface ErrorStateProps {
  error: Error | null;
  onRetry?: () => void;
  retryLabel?: string;
}

export const ErrorState = ({ error, onRetry, retryLabel = 'Tentar de novo' }: ErrorStateProps) => (
  <div role="alert" className="mx-auto my-16 max-w-md text-center">
    <Mascot tone="vermelho" variant="error" size="sm" className="mb-4" />
    <p className="text-h4">Não deu para carregar</p>
    <p className="mt-1.5 text-small text-ink-2">{error?.message ?? 'Tente de novo em instantes.'}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
        <UndoIcon size={16} />
        {retryLabel}
      </Button>
    )}
  </div>
);

interface PendingStateProps {
  queries: Pick<UseQueryResult, 'isLoadingError' | 'error' | 'refetch'>[];
}

/** Para a página que espera várias queries: enquanto faltam dados, mostra o carregamento ou o erro de quem falhou. */
export const PendingState = ({ queries }: PendingStateProps) => {
  const failed = queries.filter((query) => query.isLoadingError);
  if (failed.length === 0) return <LoadingState />;
  return <ErrorState error={failed[0].error} onRetry={() => failed.forEach((query) => void query.refetch())} />;
};

interface QueryViewProps<Data> {
  query: Pick<UseQueryResult<Data>, 'isPending' | 'isError' | 'error' | 'data' | 'refetch'>;
  loadingLabel?: string;
  children: (data: Data) => ReactNode;
}

/** Releitura que falhou com a tela já montada: avisa sem tirar o que a pessoa está vendo ou digitando. */
const StaleNotice = ({ onRetry }: { onRetry: () => void }) => (
  <div role="status" className="mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-small text-ink-2">
    <span>Não deu para atualizar. O que está na tela pode estar desatualizado.</span>
    <Button variant="plain" size="sm" onClick={onRetry}>
      <UndoIcon size={16} />
      Tentar de novo
    </Button>
  </div>
);

/**
 * Resolve carregamento e erro de uma query para que a página só trate o caso
 * feliz. O erro só toma a tela quando não há nada para mostrar.
 */
export const QueryView = <Data,>({ query, loadingLabel, children }: QueryViewProps<Data>) => {
  if (query.isPending) return <LoadingState label={loadingLabel} />;
  if (query.data === undefined) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  // O aviso entra antes sem mudar o lugar do conteúdo, que assim não é montado de novo.
  return (
    <>
      {query.isError && <StaleNotice onRetry={() => query.refetch()} />}
      {children(query.data)}
    </>
  );
};
