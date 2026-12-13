import {
  FRETE_CENTAVOS,
  FRETE_GRATIS_A_PARTIR_DE_CENTAVOS,
  STATUS_META,
  calcularTotais,
  calcularTotaisDoPedido,
  descricaoTransicao,
  descreverStatus,
  podeTransicionar,
  proximosStatus,
  statusDisponivel,
  subtotalPedido,
  type StatusMeta,
} from './pedido.domain';
import type { FormaPagamento, ItemPedido, StatusPedido } from '../models/pedido.model';

const item = (precoUnitarioCentavos: number, quantidade: number): ItemPedido => ({
  produtoId: 1,
  nome: 'Produto teste',
  icone: '📦',
  precoUnitarioCentavos,
  quantidade,
});

describe('regras de totais do pedido', () => {
  it('cobra frete fixo abaixo do limite de frete grátis', () => {
    const totais = calcularTotais('cartao', 10000);

    expect(totais.subtotalCentavos).toBe(10000);
    expect(totais.descontoCentavos).toBe(0);
    expect(totais.freteCentavos).toBe(FRETE_CENTAVOS);
    expect(totais.totalCentavos).toBe(10000 + FRETE_CENTAVOS);
  });

  it('zera o frete exatamente no limite de frete grátis', () => {
    const totais = calcularTotais('boleto', FRETE_GRATIS_A_PARTIR_DE_CENTAVOS);

    expect(totais.freteCentavos).toBe(0);
    expect(totais.totalCentavos).toBe(FRETE_GRATIS_A_PARTIR_DE_CENTAVOS);
  });

  it('não cobra frete para carrinho vazio', () => {
    const totais = calcularTotais('pix', 0);

    expect(totais).toEqual({
      subtotalCentavos: 0,
      descontoCentavos: 0,
      freteCentavos: 0,
      totalCentavos: 0,
    });
  });

  it('aplica 5% de desconto no Pix sobre o subtotal e arredonda', () => {
    const totais = calcularTotais('pix', 9999);

    expect(totais.descontoCentavos).toBe(500);
    expect(totais.freteCentavos).toBe(FRETE_CENTAVOS);
    expect(totais.totalCentavos).toBe(9999 + FRETE_CENTAVOS - 500);
  });

  it('não aplica desconto nas demais formas de pagamento', () => {
    const formas: FormaPagamento[] = ['cartao', 'boleto'];

    for (const forma of formas) {
      expect(calcularTotais(forma, 50000).descontoCentavos).toBe(0);
    }
  });

  it('soma o subtotal a partir dos itens do pedido', () => {
    expect(subtotalPedido({ itens: [item(2500, 2), item(1000, 3)] })).toBe(8000);
  });

  it('calcula os totais completos de um pedido', () => {
    const totais = calcularTotaisDoPedido({
      pagamento: 'pix',
      itens: [item(10000, 2)],
    });

    expect(totais.subtotalCentavos).toBe(20000);
    expect(totais.descontoCentavos).toBe(1000);
    expect(totais.freteCentavos).toBe(0);
    expect(totais.totalCentavos).toBe(19000);
  });
});

describe('fluxo de status do pedido', () => {
  it('permite apenas as transições previstas', () => {
    expect(podeTransicionar('pendente', 'pago')).toBe(true);
    expect(podeTransicionar('pendente', 'cancelado')).toBe(true);
    expect(podeTransicionar('pendente', 'enviado')).toBe(false);
    expect(podeTransicionar('pago', 'enviado')).toBe(true);
    expect(podeTransicionar('enviado', 'entregue')).toBe(true);
    expect(podeTransicionar('entregue', 'cancelado')).toBe(false);
    expect(podeTransicionar('cancelado', 'pago')).toBe(false);
  });

  it('expõe os próximos status de cada etapa', () => {
    expect(proximosStatus('pendente')).toEqual(['pago', 'cancelado']);
    expect(proximosStatus('pago')).toEqual(['enviado', 'cancelado']);
    expect(proximosStatus('enviado')).toEqual(['entregue']);
    expect(proximosStatus('entregue')).toEqual([]);
    expect(proximosStatus('cancelado')).toEqual([]);
  });

  it('indica se o status ainda aceita movimentação', () => {
    expect(statusDisponivel('pendente')).toBe(true);
    expect(statusDisponivel('entregue')).toBe(false);
    expect(statusDisponivel('cancelado')).toBe(false);
  });

  it('descreve cada transição com uma mensagem de histórico', () => {
    const descricoes: Record<StatusPedido, string> = {
      pendente: 'Pedido recebido',
      pago: 'Pagamento confirmado',
      enviado: 'Pedido despachado para transporte',
      entregue: 'Entrega confirmada pelo cliente',
      cancelado: 'Pedido cancelado',
    };

    for (const [status, descricao] of Object.entries(descricoes)) {
      expect(descricaoTransicao(status as StatusPedido)).toBe(descricao);
    }
  });

  it('mantém metadados completos para todos os status', () => {
    const status: StatusPedido[] = ['pendente', 'pago', 'enviado', 'entregue', 'cancelado'];

    for (const valor of status) {
      const meta: StatusMeta = STATUS_META[valor];
      expect(meta.rotulo.length).toBeGreaterThan(0);
      expect(meta.icone.length).toBeGreaterThan(0);
      expect(meta.classe.startsWith('status-')).toBe(true);
      expect(descreverStatus(valor)).toBe(meta.descricao);
    }
  });
});
