import type { Produto } from './produto.model';

export interface ItemCarrinho {
  readonly produto: Produto;
  readonly quantidade: number;
}

export interface ResumoCarrinho {
  readonly quantidadeItens: number;
  readonly subtotalCentavos: number;
  readonly descontoCentavos: number;
  readonly freteCentavos: number;
  readonly totalCentavos: number;
  readonly faltaParaFreteGratisCentavos: number;
  readonly percentualFreteGratis: number;
}
