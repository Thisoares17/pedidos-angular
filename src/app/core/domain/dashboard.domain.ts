import type { MetricasDashboard, Periodo } from '../models/dashboard.model';
import type { Pedido, StatusPedido } from '../models/pedido.model';
import { STATUS_PEDIDO } from '../models/pedido.model';
import { calcularTotaisDoPedido } from './pedido.domain';

const DIAS_POR_PERIODO: Record<Exclude<Periodo, 'todos'>, number> = {
  '30d': 30,
  '90d': 90,
};

export function filtrarPorPeriodo(
  pedidos: readonly Pedido[],
  periodo: Periodo,
  agora: number = Date.now(),
): readonly Pedido[] {
  if (periodo === 'todos') return pedidos;
  const limite = agora - DIAS_POR_PERIODO[periodo] * 24 * 60 * 60 * 1000;
  return pedidos.filter((pedido) => new Date(pedido.criadoEm).getTime() >= limite);
}

export function calcularMetricas(
  todosPedidos: readonly Pedido[],
  periodo: Periodo = 'todos',
  agora: number = Date.now(),
): MetricasDashboard {
  const pedidos = filtrarPorPeriodo(todosPedidos, periodo, agora);
  const validos = pedidos.filter((pedido) => pedido.status !== 'cancelado');
  const faturamentoCentavos = validos.reduce(
    (total, pedido) => total + calcularTotaisDoPedido(pedido).totalCentavos,
    0,
  );
  const contagem = (status: StatusPedido): number =>
    pedidos.filter((pedido) => pedido.status === status).length;
  const entregues = contagem('entregue');
  const cancelados = contagem('cancelado');

  return {
    totalPedidos: pedidos.length,
    faturamentoCentavos,
    ticketMedioCentavos:
      validos.length === 0 ? 0 : Math.round(faturamentoCentavos / validos.length),
    pendentes: contagem('pendente') + contagem('pago'),
    entregues,
    cancelados,
    taxaEntrega: pedidos.length === 0 ? 0 : Math.round((entregues / pedidos.length) * 100),
    porStatus: STATUS_PEDIDO.map((status) => ({
      status,
      total: contagem(status),
      percentual:
        pedidos.length === 0 ? 0 : Math.round((contagem(status) / pedidos.length) * 100),
    })),
  };
}
