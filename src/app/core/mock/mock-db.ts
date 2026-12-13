import type { Pedido, EventoStatus, ItemPedido, StatusPedido } from '../models/pedido.model';
import type { Produto } from '../models/produto.model';
import { descricaoTransicao } from '../domain/pedido.domain';

export interface Banco {
  produtos: Produto[];
  pedidos: Pedido[];
  proximoProdutoId: number;
  proximoPedidoId: number;
}

export const BANCO_STORAGE_KEY = 'pedidos-app.db.v1';

const PRODUTOS_SEED: readonly Produto[] = [
  {
    id: 1,
    nome: 'Fone Bluetooth Aurora',
    descricao: 'Cancelamento de ruído ativo, 32h de bateria e estojo compacto.',
    categoria: 'Eletrônicos',
    precoCentavos: 24990,
    estoque: 12,
    icone: '🎧',
    destaque: true,
  },
  {
    id: 2,
    nome: 'Teclado Mecânico Vega',
    descricao: 'Switches lineares, layout ABNT2 e iluminação RGB por tecla.',
    categoria: 'Eletrônicos',
    precoCentavos: 38990,
    estoque: 7,
    icone: '⌨️',
    destaque: false,
  },
  {
    id: 3,
    nome: 'Livro: Arquitetura Limpa',
    descricao: 'Princípios de design de software para sistemas sustentáveis.',
    categoria: 'Livros',
    precoCentavos: 8990,
    estoque: 20,
    icone: '📘',
    destaque: true,
  },
  {
    id: 4,
    nome: 'Luminária de Mesa Nórdica',
    descricao: 'Luz quente regulável, estrutura em madeira e acabamento fosco.',
    categoria: 'Casa',
    precoCentavos: 14990,
    estoque: 4,
    icone: '💡',
    destaque: false,
  },
  {
    id: 5,
    nome: 'Console Retrô Pixel',
    descricao: 'Edição limitada com 200 jogos clássicos e dois controles.',
    categoria: 'Games',
    precoCentavos: 45990,
    estoque: 3,
    icone: '🕹️',
    destaque: true,
  },
  {
    id: 6,
    nome: 'Caneca Térmica 500ml',
    descricao: 'Mantém a temperatura por 8 horas, tampa antivazamento.',
    categoria: 'Casa',
    precoCentavos: 6990,
    estoque: 35,
    icone: '☕',
    destaque: false,
  },
  {
    id: 7,
    nome: 'Monitor UltraWide 27"',
    descricao: 'Resolução QHD, 165Hz, ideal para produtividade e jogos.',
    categoria: 'Eletrônicos',
    precoCentavos: 189990,
    estoque: 2,
    icone: '🖥️',
    destaque: true,
  },
  {
    id: 8,
    nome: 'Livro: Refatoração',
    descricao: 'Técnicas para melhorar o design de código existente.',
    categoria: 'Livros',
    precoCentavos: 11990,
    estoque: 9,
    icone: '📗',
    destaque: false,
  },
  {
    id: 9,
    nome: 'Headset Gamer Comet',
    descricao: 'Som surround 7.1, microfone removível e espuma memory foam.',
    categoria: 'Games',
    precoCentavos: 29990,
    estoque: 0,
    icone: '🎮',
    destaque: false,
  },
  {
    id: 10,
    nome: 'Organizador de Mesa',
    descricao: 'Compacto, com compartimentos moduláveis e acabamento em bambu.',
    categoria: 'Casa',
    precoCentavos: 4990,
    estoque: 16,
    icone: '🗂️',
    destaque: false,
  },
];

function diasAtras(dias: number, horas = 0): string {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  data.setHours(data.getHours() - horas);
  return data.toISOString();
}

function item(produtoId: number, quantidade: number): ItemPedido {
  const produto = PRODUTOS_SEED.find((candidato) => candidato.id === produtoId);
  if (!produto) throw new Error(`Produto seed ${produtoId} não encontrado`);
  return {
    produtoId,
    nome: produto.nome,
    icone: produto.icone,
    precoUnitarioCentavos: produto.precoCentavos,
    quantidade,
  };
}

const CAMINHO_STATUS: Record<StatusPedido, readonly StatusPedido[]> = {
  pendente: ['pendente'],
  pago: ['pendente', 'pago'],
  enviado: ['pendente', 'pago', 'enviado'],
  entregue: ['pendente', 'pago', 'enviado', 'entregue'],
  cancelado: ['pendente', 'cancelado'],
};

function historico(status: StatusPedido, criadoEm: string, motivo?: string): EventoStatus[] {
  const caminho = CAMINHO_STATUS[status];
  const inicio = new Date(criadoEm).getTime();
  return caminho.map((etapa, indice) => ({
    status: etapa,
    em: new Date(inicio + indice * 90 * 60 * 1000).toISOString(),
    descricao:
      etapa === 'cancelado' && motivo
        ? `Pedido cancelado: ${motivo}`
        : descricaoTransicao(etapa),
  }));
}

function pedidoSeed(
  params: Omit<Pedido, 'historico' | 'itens' | 'pagamento' | 'endereco' | 'cliente' | 'usuarioEmail'> & {
    itens: ReadonlyArray<{ produtoId: number; quantidade: number }>;
  },
): Pedido {
  return {
    id: params.id,
    cliente: {
      nome: 'Cliente Demonstração',
      email: 'cliente@pedidos.dev',
      telefone: '(11) 99999-0000',
    },
    endereco: 'Rua das Palmeiras, 120 — São Paulo/SP',
    pagamento: 'pix',
    itens: params.itens.map((linha) => item(linha.produtoId, linha.quantidade)),
    status: params.status,
    criadoEm: params.criadoEm,
    motivoCancelamento: params.motivoCancelamento,
    historico: historico(params.status, params.criadoEm, params.motivoCancelamento),
    usuarioEmail: 'cliente@pedidos.dev',
  };
}

function criarSeed(): Banco {
  return {
    produtos: PRODUTOS_SEED.map((produto) => ({ ...produto })),
    pedidos: [
      pedidoSeed({
        id: 1004,
        status: 'pendente',
        criadoEm: diasAtras(1, 3),
        itens: [
          { produtoId: 1, quantidade: 1 },
          { produtoId: 6, quantidade: 2 },
        ],
      }),
      pedidoSeed({
        id: 1003,
        status: 'pago',
        criadoEm: diasAtras(4, 7),
        itens: [
          { produtoId: 2, quantidade: 1 },
          { produtoId: 3, quantidade: 1 },
        ],
      }),
      pedidoSeed({
        id: 1002,
        status: 'enviado',
        criadoEm: diasAtras(9),
        itens: [{ produtoId: 5, quantidade: 1 }],
      }),
      pedidoSeed({
        id: 1001,
        status: 'entregue',
        criadoEm: diasAtras(21),
        itens: [
          { produtoId: 4, quantidade: 1 },
          { produtoId: 8, quantidade: 1 },
        ],
      }),
      pedidoSeed({
        id: 1000,
        status: 'cancelado',
        criadoEm: diasAtras(35),
        itens: [{ produtoId: 7, quantidade: 1 }],
        motivoCancelamento: 'Cliente desistiu da compra',
      }),
    ],
    proximoProdutoId: 11,
    proximoPedidoId: 1005,
  };
}

let cache: Banco | null = null;

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function bancoValido(valor: unknown): valor is Banco {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'produtos' in valor &&
    'pedidos' in valor &&
    Array.isArray(valor.produtos) &&
    Array.isArray(valor.pedidos) &&
    'proximoProdutoId' in valor &&
    typeof valor.proximoProdutoId === 'number' &&
    'proximoPedidoId' in valor &&
    typeof valor.proximoPedidoId === 'number'
  );
}

/** Lê o "banco" persistido, criando o seed na primeira execução. */
export function lerBanco(): Banco {
  if (cache) return cache;

  const armazenamento = storage();
  const bruto = armazenamento?.getItem(BANCO_STORAGE_KEY);
  if (bruto) {
    try {
      const dados: unknown = JSON.parse(bruto);
      if (bancoValido(dados)) {
        cache = dados;
        return cache;
      }
    } catch {
      // Conteúdo inválido: recria o seed.
    }
  }

  cache = criarSeed();
  armazenamento?.setItem(BANCO_STORAGE_KEY, JSON.stringify(cache));
  return cache;
}

export function salvarBanco(banco: Banco): void {
  cache = banco;
  storage()?.setItem(BANCO_STORAGE_KEY, JSON.stringify(banco));
}

/** Usado pelos testes e pelo botão de reiniciar demonstração. */
export function resetMockDb(): void {
  cache = null;
  const armazenamento = storage();
  armazenamento?.removeItem(BANCO_STORAGE_KEY);
  lerBanco();
}
