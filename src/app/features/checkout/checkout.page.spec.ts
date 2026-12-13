import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { FormGroup } from '@angular/forms';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import type { TotaisPedido } from '../../core/models/pedido.model';
import type { Pedido } from '../../core/models/pedido.model';
import type { Produto } from '../../core/models/produto.model';
import { NotificationService } from '../../core/services/notification.service';
import { PedidosService } from '../../core/services/pedidos.service';
import { CartStore } from '../../core/state/cart.store';
import { OrdersStore } from '../../core/state/orders.store';
import { CheckoutPage } from './checkout.page';

interface PaginaTeste {
  form: FormGroup;
  finalizar(): void;
  totais$: import('rxjs').Observable<TotaisPedido>;
}

function produto(overrides: Partial<Produto> = {}): Produto {
  return {
    id: 1,
    nome: 'Fone Bluetooth Aurora',
    descricao: 'Fone de teste',
    categoria: 'Eletrônicos',
    precoCentavos: 10000,
    estoque: 10,
    icone: '🎧',
    destaque: false,
    ...overrides,
  };
}

function pedidoCriado(): Pedido {
  return {
    id: 77,
    cliente: {
      nome: 'Cliente Teste',
      email: 'cliente@pedidos.dev',
      telefone: '(11) 99999-0000',
    },
    endereco: 'Rua das Palmeiras, 120 — São Paulo/SP',
    pagamento: 'pix',
    itens: [
      {
        produtoId: 1,
        nome: 'Fone Bluetooth Aurora',
        icone: '🎧',
        precoUnitarioCentavos: 10000,
        quantidade: 2,
      },
    ],
    status: 'pendente',
    criadoEm: new Date().toISOString(),
    historico: [],
    usuarioEmail: 'cliente@pedidos.dev',
  };
}

const VALORES_FORMULARIO = {
  nome: 'Cliente Teste',
  email: 'cliente@pedidos.dev',
  telefone: '(11) 99999-0000',
  endereco: 'Rua das Palmeiras, 120 — São Paulo/SP',
  pagamento: 'pix' as const,
  aceite: true,
};

describe('CheckoutPage', () => {
  let fixture: ComponentFixture<CheckoutPage>;
  let pagina: PaginaTeste;
  let cart: CartStore;
  let orders: OrdersStore;
  let router: Router;
  let pedidos: { criar: ReturnType<typeof vi.fn> };
  let notificacao: { sucesso: ReturnType<typeof vi.fn>; erro: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    pedidos = { criar: vi.fn() };
    notificacao = { sucesso: vi.fn(), erro: vi.fn(), info: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [CheckoutPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: signal({
              id: 2,
              nome: 'Cliente Demonstração',
              email: 'cliente@pedidos.dev',
              papel: 'cliente',
            }),
          },
        },
        { provide: NotificationService, useValue: notificacao },
        { provide: PedidosService, useValue: pedidos },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutPage);
    pagina = fixture.componentInstance as unknown as PaginaTeste;
    cart = TestBed.inject(CartStore);
    orders = TestBed.inject(OrdersStore);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('pré-preenche nome e e-mail do usuário autenticado', () => {
    expect(pagina.form.controls['nome']?.value).toBe('Cliente Demonstração');
    expect(pagina.form.controls['email']?.value).toBe('cliente@pedidos.dev');
    expect(pagina.form.controls['pagamento']?.value).toBe('pix');
  });

  it('calcula o total com desconto Pix e reage à troca de pagamento', async () => {
    cart.adicionar(produto(), 2);

    const comPix = await firstValueFrom(pagina.totais$);
    expect(comPix).toEqual({
      subtotalCentavos: 20000,
      descontoCentavos: 1000,
      freteCentavos: 0,
      totalCentavos: 19000,
    });

    pagina.form.controls['pagamento']?.setValue('cartao');
    const comCartao = await firstValueFrom(pagina.totais$);
    expect(comCartao.descontoCentavos).toBe(0);
    expect(comCartao.totalCentavos).toBe(20000);
  });

  it('cria o pedido, limpa o carrinho e navega para o detalhe', () => {
    cart.adicionar(produto(), 2);
    pagina.form.setValue(VALORES_FORMULARIO);
    pedidos.criar.mockReturnValue(of(pedidoCriado()));

    pagina.finalizar();

    expect(pedidos.criar).toHaveBeenCalledWith({
      cliente: {
        nome: 'Cliente Teste',
        email: 'cliente@pedidos.dev',
        telefone: '(11) 99999-0000',
      },
      endereco: 'Rua das Palmeiras, 120 — São Paulo/SP',
      pagamento: 'pix',
      itens: [{ produtoId: 1, quantidade: 2 }],
    });
    expect(cart.quantidadeItens()).toBe(0);
    expect(orders.snapshot().map((pedido) => pedido.id)).toEqual([77]);
    expect(notificacao.sucesso).toHaveBeenCalledWith('Pedido #77 criado com sucesso!');
    expect(router.navigate).toHaveBeenCalledWith(['/pedidos', 77]);
  });

  it('bloqueia o envio de formulário inválido', () => {
    cart.adicionar(produto());
    pagina.form.patchValue({ nome: '', email: 'invalido', telefone: '', endereco: 'curto' });

    pagina.finalizar();

    expect(pedidos.criar).not.toHaveBeenCalled();
    expect(notificacao.erro).toHaveBeenCalledWith(
      'Revise os campos destacados antes de finalizar.',
    );
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('redireciona para o carrinho quando não há itens', () => {
    pagina.form.setValue(VALORES_FORMULARIO);

    pagina.finalizar();

    expect(pedidos.criar).not.toHaveBeenCalled();
    expect(notificacao.erro).toHaveBeenCalledWith('Seu carrinho está vazio.');
    expect(router.navigate).toHaveBeenCalledWith(['/carrinho']);
  });
});
