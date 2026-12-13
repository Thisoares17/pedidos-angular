import type {
  FormaPagamento,
  Pedido,
  StatusPedido,
  TotaisPedido,
} from '../models/pedido.model';

/** Regras de negócio compartilhadas entre UI, store e API simulada. */
export const DESCONTO_PIX = 0.05;
export const FRETE_CENTAVOS = 1490;
export const FRETE_GRATIS_A_PARTIR_DE_CENTAVOS = 20000;

export const TRANSICOES: Record<StatusPedido, readonly StatusPedido[]> = {
  pendente: ['pago', 'cancelado'],
  pago: ['enviado', 'cancelado'],
  enviado: ['entregue'],
  entregue: [],
  cancelado: [],
};

export interface StatusMeta {
  readonly rotulo: string;
  readonly descricao: string;
  readonly icone: string;
  readonly classe: string;
}

export const STATUS_META: Record<StatusPedido, StatusMeta> = {
  pendente: {
    rotulo: 'Pendente',
    descricao: 'Aguardando confirmação do pagamento',
    icone: 'schedule',
    classe: 'status-pendente',
  },
  pago: {
    rotulo: 'Pago',
    descricao: 'Pagamento confirmado',
    icone: 'verified',
    classe: 'status-pago',
  },
  enviado: {
    rotulo: 'Enviado',
    descricao: 'Pedido a caminho do cliente',
    icone: 'local_shipping',
    classe: 'status-enviado',
  },
  entregue: {
    rotulo: 'Entregue',
    descricao: 'Pedido entregue ao cliente',
    icone: 'check_circle',
    classe: 'status-entregue',
  },
  cancelado: {
    rotulo: 'Cancelado',
    descricao: 'Pedido cancelado',
    icone: 'cancel',
    classe: 'status-cancelado',
  },
};

export const PAGAMENTO_META: Record<FormaPagamento, { rotulo: string; icone: string }> = {
  pix: { rotulo: 'Pix', icone: 'qr_code_2' },
  cartao: { rotulo: 'Cartão de crédito', icone: 'credit_card' },
  boleto: { rotulo: 'Boleto', icone: 'receipt_long' },
};

export function subtotalPedido(pedido: Pick<Pedido, 'itens'>): number {
  return pedido.itens.reduce(
    (total, item) => total + item.precoUnitarioCentavos * item.quantidade,
    0,
  );
}

/**
 * Calcula subtotal, desconto e frete.
 * O Pix dá 5% de desconto sobre o subtotal; o frete nunca recebe desconto.
 */
export function calcularTotais(
  pagamento: FormaPagamento,
  subtotalCentavos: number,
): TotaisPedido {
  const descontoCentavos =
    pagamento === 'pix' ? Math.round(subtotalCentavos * DESCONTO_PIX) : 0;
  const freteCentavos =
    subtotalCentavos === 0 || subtotalCentavos >= FRETE_GRATIS_A_PARTIR_DE_CENTAVOS
      ? 0
      : FRETE_CENTAVOS;

  return {
    subtotalCentavos,
    descontoCentavos,
    freteCentavos,
    totalCentavos: subtotalCentavos + freteCentavos - descontoCentavos,
  };
}

export function calcularTotaisDoPedido(pedido: Pick<Pedido, 'itens' | 'pagamento'>): TotaisPedido {
  return calcularTotais(pedido.pagamento, subtotalPedido(pedido));
}

export function podeTransicionar(de: StatusPedido, para: StatusPedido): boolean {
  return TRANSICOES[de].includes(para);
}

export function proximosStatus(de: StatusPedido): readonly StatusPedido[] {
  return TRANSICOES[de];
}

export function statusDisponivel(status: StatusPedido): boolean {
  return TRANSICOES[status].length > 0;
}

export function descricaoTransicao(para: StatusPedido): string {
  switch (para) {
    case 'pago':
      return 'Pagamento confirmado';
    case 'enviado':
      return 'Pedido despachado para transporte';
    case 'entregue':
      return 'Entrega confirmada pelo cliente';
    case 'cancelado':
      return 'Pedido cancelado';
    case 'pendente':
      return 'Pedido recebido';
  }
}

/** Exaustividade: um novo status quebra a compilação aqui. */
export function assertNever(valor: never): never {
  throw new Error(`Valor não tratado: ${String(valor)}`);
}

export function descreverStatus(status: StatusPedido): string {
  return STATUS_META[status].descricao;
}
