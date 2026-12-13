import type { ItemCarrinho, ResumoCarrinho } from '../models/carrinho.model';
import {
  FRETE_CENTAVOS,
  FRETE_GRATIS_A_PARTIR_DE_CENTAVOS,
} from './pedido.domain';

export function resumirCarrinho(itens: readonly ItemCarrinho[]): ResumoCarrinho {
  const quantidadeItens = itens.reduce((total, item) => total + item.quantidade, 0);
  const subtotalCentavos = itens.reduce(
    (total, item) => total + item.produto.precoCentavos * item.quantidade,
    0,
  );
  const freteCentavos =
    subtotalCentavos === 0 || subtotalCentavos >= FRETE_GRATIS_A_PARTIR_DE_CENTAVOS
      ? 0
      : FRETE_CENTAVOS;

  return {
    quantidadeItens,
    subtotalCentavos,
    descontoCentavos: 0,
    freteCentavos,
    totalCentavos: subtotalCentavos + freteCentavos,
    faltaParaFreteGratisCentavos: Math.max(
      0,
      FRETE_GRATIS_A_PARTIR_DE_CENTAVOS - subtotalCentavos,
    ),
    percentualFreteGratis: Math.min(
      100,
      Math.round((subtotalCentavos / FRETE_GRATIS_A_PARTIR_DE_CENTAVOS) * 100),
    ),
  };
}
