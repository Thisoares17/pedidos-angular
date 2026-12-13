import { TestBed } from '@angular/core/testing';
import { FRETE_CENTAVOS } from '../domain/pedido.domain';
import type { Produto } from '../models/produto.model';
import { CartStore } from './cart.store';

function produto(overrides: Partial<Produto> = {}): Produto {
  return {
    id: 1,
    nome: 'Fone Bluetooth',
    descricao: 'Fone de teste',
    categoria: 'Eletrônicos',
    precoCentavos: 10000,
    estoque: 5,
    icone: '🎧',
    destaque: false,
    ...overrides,
  };
}

describe('CartStore', () => {
  let store: CartStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(CartStore);
  });

  it('inicia vazio', () => {
    expect(store.quantidadeItens()).toBe(0);
    expect(store.totalCentavos()).toBe(0);
    expect(store.vazio()).toBe(true);
    expect(store.temItens()).toBe(false);
    expect(store.itensSnapshot()).toEqual([]);
  });

  it('adiciona produto e mantém sinais derivados sincronizados', () => {
    expect(store.adicionar(produto())).toBe(true);

    expect(store.quantidadeDe(1)).toBe(1);
    expect(store.quantidadeItens()).toBe(1);
    expect(store.totalCentavos()).toBe(10000 + FRETE_CENTAVOS);
    expect(store.vazio()).toBe(false);
    expect(store.temItens()).toBe(true);
  });

  it('incrementa a quantidade do item já existente', () => {
    store.adicionar(produto());
    store.adicionar(produto(), 2);

    expect(store.quantidadeDe(1)).toBe(3);
    expect(store.itensSnapshot()).toHaveLength(1);
  });

  it('nunca ultrapassa o estoque disponível', () => {
    store.adicionar(produto({ estoque: 3 }), 10);

    expect(store.quantidadeDe(1)).toBe(3);
  });

  it('limita também o incremento de item existente ao estoque', () => {
    store.adicionar(produto({ estoque: 4 }), 3);
    store.adicionar(produto({ estoque: 4 }), 10);

    expect(store.quantidadeDe(1)).toBe(4);
  });

  it('recusa produtos esgotados ou quantidades inválidas', () => {
    expect(store.adicionar(produto({ estoque: 0 }))).toBe(false);
    expect(store.adicionar(produto(), 0)).toBe(false);
    expect(store.quantidadeItens()).toBe(0);
  });

  it('altera a quantidade respeitando o estoque', () => {
    store.adicionar(produto({ estoque: 5 }), 2);
    store.alterarQuantidade(1, 99);

    expect(store.quantidadeDe(1)).toBe(5);
  });

  it('remove o item quando a quantidade chega a zero', () => {
    store.adicionar(produto());
    store.alterarQuantidade(1, 0);

    expect(store.itensSnapshot()).toEqual([]);
    expect(store.vazio()).toBe(true);
  });

  it('remove pelo id e limpa todo o carrinho', () => {
    store.adicionar(produto({ id: 1 }));
    store.adicionar(produto({ id: 2, nome: 'Teclado' }));

    store.remover(1);
    expect(store.itensSnapshot().map((item) => item.produto.id)).toEqual([2]);

    store.limpar();
    expect(store.itensSnapshot()).toEqual([]);
    expect(store.totalCentavos()).toBe(0);
  });

  it('ignora operações sobre produtos que não estão no carrinho', () => {
    store.adicionar(produto({ id: 1 }));
    store.alterarQuantidade(999, 4);
    store.remover(999);

    expect(store.itensSnapshot()).toHaveLength(1);
    expect(store.quantidadeDe(999)).toBe(0);
  });
});
