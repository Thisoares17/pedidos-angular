import { TestBed } from '@angular/core/testing';
import type { Produto } from '../../../core/models/produto.model';
import { ProdutoCardComponent } from './produto-card.component';

function produto(overrides: Partial<Produto> = {}): Produto {
  return {
    id: 1,
    nome: 'Fone Bluetooth Aurora',
    descricao: 'Cancelamento de ruído ativo e 32h de bateria.',
    categoria: 'Eletrônicos',
    precoCentavos: 24990,
    estoque: 5,
    icone: '🎧',
    destaque: true,
    ...overrides,
  };
}

async function renderizar(dados: Produto, quantidadeNoCarrinho = 0) {
  await TestBed.configureTestingModule({
    imports: [ProdutoCardComponent],
  }).compileComponents();

  const fixture = TestBed.createComponent(ProdutoCardComponent);
  fixture.componentRef.setInput('produto', dados);
  fixture.componentRef.setInput('quantidadeNoCarrinho', quantidadeNoCarrinho);
  await fixture.whenStable();
  return { fixture, elemento: fixture.nativeElement as HTMLElement };
}

describe('ProdutoCardComponent', () => {
  it('renderiza os dados do produto e o preço formatado', async () => {
    const { elemento } = await renderizar(produto());

    expect(elemento.querySelector('h3')?.textContent).toContain('Fone Bluetooth Aurora');
    expect(elemento.textContent).toContain('Eletrônicos');
    expect(elemento.textContent).toContain('249,90');
    expect(elemento.textContent).toContain('Destaque');
  });

  it('emite o produto ao clicar em adicionar', async () => {
    const { fixture, elemento } = await renderizar(produto());
    const emitidos: Produto[] = [];
    fixture.componentInstance.adicionar.subscribe((valor) => emitidos.push(valor));

    const botao = elemento.querySelector('button') as HTMLButtonElement;
    botao.click();

    expect(emitidos).toHaveLength(1);
    expect(emitidos[0]?.id).toBe(1);
  });

  it('mostra a quantidade que já está no carrinho', async () => {
    const { elemento } = await renderizar(produto(), 2);

    expect(elemento.querySelector('.no-carrinho')?.textContent).toContain('2');
  });

  it('desabilita a compra de produto esgotado', async () => {
    const { elemento } = await renderizar(produto({ estoque: 0 }));
    const botao = elemento.querySelector('button') as HTMLButtonElement;

    expect(botao.disabled).toBe(true);
    expect(elemento.textContent).toContain('Esgotado');
  });

  it('classifica estoque baixo e exibe aviso', async () => {
    const { elemento } = await renderizar(produto({ estoque: 2 }));

    expect(elemento.textContent).toContain('Últimas 2 unidades');
    expect(elemento.querySelector('.estoque')?.classList.contains('baixo')).toBe(true);
  });
});
