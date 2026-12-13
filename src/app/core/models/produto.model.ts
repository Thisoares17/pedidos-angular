export const CATEGORIAS = ['Eletrônicos', 'Livros', 'Casa', 'Games'] as const;

export type Categoria = (typeof CATEGORIAS)[number];

export interface Produto {
  readonly id: number;
  readonly nome: string;
  readonly descricao: string;
  readonly categoria: Categoria;
  /** Preço em centavos: dinheiro nunca é representado com ponto flutuante. */
  readonly precoCentavos: number;
  readonly estoque: number;
  readonly icone: string;
  readonly destaque: boolean;
}

export type NovoProduto = Omit<Produto, 'id'>;

export type AtualizacaoProduto = Partial<NovoProduto>;

export interface FiltrosProduto {
  busca?: string;
  categoria?: Categoria | 'todas';
}

export type OrdenacaoProduto = 'nome' | 'menor-preco' | 'maior-preco' | 'estoque';

export type NivelEstoque = 'esgotado' | 'baixo' | 'medio' | 'alto';

export function nivelEstoque(estoque: number): NivelEstoque {
  if (estoque <= 0) return 'esgotado';
  if (estoque <= 3) return 'baixo';
  if (estoque <= 8) return 'medio';
  return 'alto';
}
