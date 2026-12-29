import axios from 'axios';
import { paths } from '@/routes/paths';
import { tokenStorage } from './tokenStorage';

export const AUTH_UNAUTHORIZED_EVENT = 'auth:unauthorized';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = apiClient;

/** Demonstração sem backend: os `*Api.ts` respondem pelos mocks. */
export const mocksEnabled = import.meta.env.VITE_USE_MOCKS === 'true';

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      tokenStorage.clearSession();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
        if (!window.location.pathname.startsWith(paths.login)) {
          window.location.href = paths.login;
        }
      }
    }

    if (error.request && !error.response) {
      error.message = 'Não foi possível falar com o servidor. Confira a internet e tente de novo.';
      return Promise.reject(error);
    }

    const rawMessage = error.response?.data?.message;
    const fallbackMessage =
      error.response?.status === 503
        ? 'Não foi possível enviar o e-mail agora. Tente de novo em instantes.'
        : error.message || 'Ocorreu um erro inesperado no servidor.';
    const customMessage = Array.isArray(rawMessage) ? rawMessage.join(', ') : rawMessage || fallbackMessage;

    error.message = customMessage;
    // O `code` do corpo diz qual regra recusou; sem ele, fica o do axios.
    error.code = error.response?.data?.code ?? error.code;
    return Promise.reject(error);
  },
);
