export const STATUS_PEDIDO = ['pendente', 'pago', 'enviado', 'entregue', 'cancelado'] as const;

export type StatusPedido = (typeof STATUS_PEDIDO)[number];

export const FORMAS_PAGAMENTO = ['pix', 'cartao', 'boleto'] as const;

export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number];

export interface ClientePedido {
  readonly nome: string;
  readonly email: string;
  readonly telefone: string;
}

export interface ItemPedido {
  readonly produtoId: number;
  readonly nome: string;
  readonly icone: string;
  /** O preço é copiado no momento da compra para preservar o histórico. */
  readonly precoUnitarioCentavos: number;
  readonly quantidade: number;
}

export interface EventoStatus {
  readonly status: StatusPedido;
  readonly em: string;
  readonly descricao: string;
}

export interface Pedido {
  readonly id: number;
  readonly cliente: ClientePedido;
  readonly endereco: string;
  readonly pagamento: FormaPagamento;
  readonly itens: readonly ItemPedido[];
  readonly status: StatusPedido;
  readonly criadoEm: string;
  readonly motivoCancelamento?: string;
  readonly historico: readonly EventoStatus[];
  /** Dono do pedido; usado pelo backend para autorização. */
  readonly usuarioEmail: string;
}

export interface NovoPedido {
  readonly cliente: ClientePedido;
  readonly endereco: string;
  readonly pagamento: FormaPagamento;
  readonly itens: ReadonlyArray<{ produtoId: number; quantidade: number }>;
}

export interface MudancaStatus {
  readonly para: StatusPedido;
  readonly motivo?: string;
}

export interface TotaisPedido {
  readonly subtotalCentavos: number;
  readonly descontoCentavos: number;
  readonly freteCentavos: number;
  readonly totalCentavos: number;
}

export type PedidoComTotais = Pedido & TotaisPedido;

export interface FiltrosPedido {
  status?: StatusPedido | 'todos';
  busca?: string;
}
