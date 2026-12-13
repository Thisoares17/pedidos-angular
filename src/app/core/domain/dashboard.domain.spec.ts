import { calcularMetricas, filtrarPorPeriodo } from './dashboard.domain';
import type { ItemPedido, Pedido, StatusPedido } from '../models/pedido.model';

const AGORA = new Date('2026-06-15T12:00:00.000Z').getTime();
const DIA = 24 * 60 * 60 * 1000;

function item(precoUnitarioCentavos: number, quantidade = 1): ItemPedido {
  return {
    produtoId: 1,
    nome: 'Produto teste',
    icone: '📦',
    precoUnitarioCentavos,
    quantidade,
  };
}

function pedido(
  id: number,
  status: StatusPedido,
  diasAtras: number,
  itens: ItemPedido[] = [item(10000)],
): Pedido {
  return {
    id,
    cliente: { nome: 'Cliente', email: 'cliente@pedidos.dev', telefone: '(11) 99999-0000' },
    endereco: 'Rua das Palmeiras, 120 — São Paulo/SP',
    pagamento: 'cartao',
    itens,
    status,
    criadoEm: new Date(AGORA - diasAtras * DIA).toISOString(),
    historico: [],
    usuarioEmail: 'cliente@pedidos.dev',
  };
}

describe('filtro por período', () => {
  const pedidos = [pedido(1, 'pendente', 1), pedido(2, 'pago', 40), pedido(3, 'entregue', 120)];

  it('mantém todos os pedidos no período "todos"', () => {
    expect(filtrarPorPeriodo(pedidos, 'todos', AGORA)).toHaveLength(3);
  });

  it('filtra os últimos 30 dias', () => {
    expect(filtrarPorPeriodo(pedidos, '30d', AGORA).map((p) => p.id)).toEqual([1]);
  });

  it('filtra os últimos 90 dias', () => {
    expect(filtrarPorPeriodo(pedidos, '90d', AGORA).map((p) => p.id)).toEqual([1, 2]);
  });
});

describe('métricas do dashboard', () => {
  it('zera os indicadores quando não há pedidos', () => {
    expect(calcularMetricas([], 'todos', AGORA)).toEqual({
      totalPedidos: 0,
      faturamentoCentavos: 0,
      ticketMedioCentavos: 0,
      pendentes: 0,
      entregues: 0,
      cancelados: 0,
      taxaEntrega: 0,
      porStatus: [
        { status: 'pendente', total: 0, percentual: 0 },
        { status: 'pago', total: 0, percentual: 0 },
        { status: 'enviado', total: 0, percentual: 0 },
        { status: 'entregue', total: 0, percentual: 0 },
        { status: 'cancelado', total: 0, percentual: 0 },
      ],
    });
  });

  it('consolida faturamento, ticket médio e distribuição por status', () => {
    const pedidos = [
      pedido(1, 'pendente', 1, [item(10000, 2)]),
      pedido(2, 'pago', 2, [item(5000)]),
      pedido(3, 'entregue', 3, [item(20000)]),
      pedido(4, 'cancelado', 4, [item(90000)]),
    ];

    const metricas = calcularMetricas(pedidos, 'todos', AGORA);

    expect(metricas.totalPedidos).toBe(4);
    // Faturamento soma o total de cada pedido válido (subtotal + frete).
    // 20000 (frete grátis) + 6490 (5000 + 1490 de frete) + 20000 (frete grátis).
    expect(metricas.faturamentoCentavos).toBe(46490);
    expect(metricas.ticketMedioCentavos).toBe(15497);
    expect(metricas.pendentes).toBe(2);
    expect(metricas.entregues).toBe(1);
    expect(metricas.cancelados).toBe(1);
    expect(metricas.taxaEntrega).toBe(25);
    expect(metricas.porStatus).toEqual([
      { status: 'pendente', total: 1, percentual: 25 },
      { status: 'pago', total: 1, percentual: 25 },
      { status: 'enviado', total: 0, percentual: 0 },
      { status: 'entregue', total: 1, percentual: 25 },
      { status: 'cancelado', total: 1, percentual: 25 },
    ]);
  });

  it('respeita o recorte de período ao calcular as métricas', () => {
    const pedidos = [pedido(1, 'pago', 5), pedido(2, 'pago', 60)];

    const metricas = calcularMetricas(pedidos, '30d', AGORA);

    expect(metricas.totalPedidos).toBe(1);
    expect(metricas.faturamentoCentavos).toBe(11490);
  });
});
