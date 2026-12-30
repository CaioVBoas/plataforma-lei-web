import { Component, type ReactNode } from 'react';
import { reportError } from '@/lib/errorReport';
import { ErrorState } from './queryStates';

interface ErrorBoundaryProps {
  children: ReactNode;
}

/** Erro de renderização em qualquer tela: sem isto, a página fica em branco. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    reportError(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    // A mensagem técnica do erro não diz nada a quem usa: fica o texto padrão.
    return <ErrorState error={null} retryLabel="Recarregar a página" onRetry={() => window.location.reload()} />;
  }
}
