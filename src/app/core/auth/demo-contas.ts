import type { Papel } from '../models/usuario.model';

/**
 * Contas de demonstração usadas apenas quando `environment.useMockApi` é true.
 * Em um backend real, credenciais jamais ficam no bundle do cliente.
 */
export interface ContaDemo {
  readonly nome: string;
  readonly email: string;
  readonly senha: string;
  readonly papel: Papel;
}

export const CONTAS_DEMO: readonly ContaDemo[] = [
  {
    nome: 'Ana Administradora',
    email: 'admin@pedidos.dev',
    senha: 'admin123',
    papel: 'admin',
  },
  {
    nome: 'Cliente Demonstração',
    email: 'cliente@pedidos.dev',
    senha: 'cliente123',
    papel: 'cliente',
  },
];
