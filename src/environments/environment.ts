/**
 * Configuração de ambiente.
 *
 * `useMockApi` mantém a aplicação autossuficiente para avaliação: o backend
 * REST é simulado por um interceptor HTTP sobre localStorage. Para apontar
 * para um backend real, basta trocar `useMockApi` para `false` e ajustar
 * `apiBaseUrl` (ver docs/backend.md).
 */
export const environment = {
  production: false,
  apiBaseUrl: '/api',
  useMockApi: true,
  mockLatencyMs: 220,
} as const;
