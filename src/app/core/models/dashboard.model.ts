import type { StatusPedido } from './pedido.model';

export const PERIODOS = ['30d', '90d', 'todos'] as const;

export type Periodo = (typeof PERIODOS)[number];

export interface ContagemStatus {
  readonly status: StatusPedido;
  readonly total: number;
  readonly percentual: number;
}

export interface MetricasDashboard {
  readonly totalPedidos: number;
  readonly faturamentoCentavos: number;
  readonly ticketMedioCentavos: number;
  readonly pendentes: number;
  readonly entregues: number;
  readonly cancelados: number;
  readonly taxaEntrega: number;
  readonly porStatus: readonly ContagemStatus[];
}
