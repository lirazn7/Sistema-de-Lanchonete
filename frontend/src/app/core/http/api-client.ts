import axios, { AxiosError } from 'axios';
import { AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY } from '../auth/auth.store';
import { ApiErrorResponse } from '../models/api.models';

const resolvedBaseUrl =
  typeof window !== 'undefined' && window.location.port === '4200'
    ? 'http://localhost:8080/api'
    : '/api';

export const apiClient = axios.create({
  baseURL: resolvedBaseUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor de Requisição: injeta automaticamente o JWT salvo no localStorage
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor de Resposta: limpa sessão local caso o token tenha expirado (401 fora do login)
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const isLoginAttempt = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isLoginAttempt) {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    }
    return Promise.reject(error);
  }
);

// Extrai a mensagem amigável enviada pelo GlobalExceptionHandler do Spring Boot
export function extractApiErrorMessage(error: unknown, fallback = 'Erro inesperado ao comunicar com o servidor.'): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;
    if (data?.fieldErrors) {
      const firstFieldMsg = Object.values(data.fieldErrors)[0];
      if (firstFieldMsg) {
        return firstFieldMsg;
      }
    }
    if (data?.message) {
      return data.message;
    }
    if (!error.response) {
      return 'Servidor Java indisponível em localhost:8080. Verifique se o backend está rodando.';
    }
  }
  return fallback;
}
