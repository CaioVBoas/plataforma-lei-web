import { isAxiosError } from 'axios';
import { apiClient, mocksEnabled } from './apiClient';

const MAX_PER_VISIT = 10;
const sent = new Set<string>();

/** A tela em que o erro aconteceu, sem query e sem dizer qual demanda ou projeto. */
const screenPath = () =>
  window.location.pathname
    .split('/')
    .map((part) => (/\d/.test(part) ? ':id' : part))
    .join('/')
    .slice(0, 200);

/**
 * Manda para a API um erro do site. Fica de fora o que a API já respondeu (ela mesma registra), o
 * erro repetido e o que passa do limite da visita.
 */
export const reportError = (error: unknown) => {
  if (mocksEnabled || isAxiosError(error)) return;
  const { name, message, stack } = error instanceof Error ? error : { name: 'Erro', message: String(error), stack: undefined };
  const text = `${name}: ${message}`.slice(0, 500);
  const key = `${text}\n${stack}`;
  if (sent.size >= MAX_PER_VISIT || sent.has(key)) return;
  sent.add(key);

  // `fetch`, e não o axios: `keepalive` deixa o envio terminar se a página fechar.
  void fetch(`${apiClient.defaults.baseURL}/client-errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: text, stack: stack?.slice(0, 4000), path: screenPath() }),
    keepalive: true,
  }).catch(() => undefined);
};

/** Os erros que ninguém tratou. Os de renderização chegam pelo `ErrorBoundary`. */
export const watchErrors = () => {
  window.addEventListener('error', (event) => {
    // Sem o objeto é aviso do navegador ou script de fora, sem nada para investigar.
    if (event.error) reportError(event.error);
  });
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason));
};
