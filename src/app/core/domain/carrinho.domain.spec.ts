import { resumirCarrinho } from './carrinho.domain';
import { FRETE_CENTAVOS, FRETE_GRATIS_A_PARTIR_DE_CENTAVOS } from './pedido.domain';
import type { ItemCarrinho } from '../models/carrinho.model';
import type { Produto } from '../models/produto.model';

function produto(precoCentavos: number): Produto {
  return {
    id: 1,
    nome: 'Produto teste',
    descricao: 'Descrição',
    categoria: 'Casa',
    precoCentavos,
    estoque: 10,
    icone: '📦',
    destaque: false,
  };
}

function item(precoCentavos: number, quantidade: number): ItemCarrinho {
  return { produto: produto(precoCentavos), quantidade };
}

describe('resumo do carrinho', () => {
  it('retorna um resumo vazio quando não há itens', () => {
    expect(resumirCarrinho([])).toEqual({
      quantidadeItens: 0,
      subtotalCentavos: 0,
      descontoCentavos: 0,
      freteCentavos: 0,
      totalCentavos: 0,
      faltaParaFreteGratisCentavos: FRETE_GRATIS_A_PARTIR_DE_CENTAVOS,
      percentualFreteGratis: 0,
    });
  });

  it('soma quantidades e subtotal e cobra frete abaixo do limite', () => {
    const resumo = resumirCarrinho([item(5000, 2), item(2500, 1)]);

    expect(resumo.quantidadeItens).toBe(3);
    expect(resumo.subtotalCentavos).toBe(12500);
    expect(resumo.freteCentavos).toBe(FRETE_CENTAVOS);
    expect(resumo.totalCentavos).toBe(12500 + FRETE_CENTAVOS);
    expect(resumo.descontoCentavos).toBe(0);
    expect(resumo.faltaParaFreteGratisCentavos).toBe(FRETE_GRATIS_A_PARTIR_DE_CENTAVOS - 12500);
    expect(resumo.percentualFreteGratis).toBe(63);
  });

  it('libera frete grátis ao atingir o valor mínimo', () => {
    const resumo = resumirCarrinho([item(20000, 1)]);

    expect(resumo.freteCentavos).toBe(0);
    expect(resumo.faltaParaFreteGratisCentavos).toBe(0);
    expect(resumo.percentualFreteGratis).toBe(100);
  });

  it('limita o progresso de frete grátis a 100%', () => {
    const resumo = resumirCarrinho([item(90000, 1)]);

    expect(resumo.percentualFreteGratis).toBe(100);
    expect(resumo.faltaParaFreteGratisCentavos).toBe(0);
  });

  it('não aplica desconto no resumo do carrinho (Pix é decidido no checkout)', () => {
    expect(resumirCarrinho([item(10000, 1)]).descontoCentavos).toBe(0);
  });
});
