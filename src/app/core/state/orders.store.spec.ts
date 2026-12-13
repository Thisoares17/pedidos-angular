import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Pedido } from '../models/pedido.model';
import { OrdersStore } from './orders.store';

function pedido(id: number, status: Pedido['status'] = 'pendente'): Pedido {
  return {
    id,
    cliente: { nome: 'Cliente', email: 'cliente@pedidos.dev', telefone: '(11) 99999-0000' },
    endereco: 'Rua das Palmeiras, 120 — São Paulo/SP',
    pagamento: 'pix',
    itens: [
      {
        produtoId: 1,
        nome: 'Fone',
        icone: '🎧',
        precoUnitarioCentavos: 10000,
        quantidade: 1,
      },
    ],
    status,
    criadoEm: new Date().toISOString(),
    historico: [],
    usuarioEmail: 'cliente@pedidos.dev',
  };
}

describe('OrdersStore', () => {
  let store: OrdersStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(OrdersStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carrega pedidos com filtros e controla o estado de carregamento', () => {
    const pedidos: Pedido[][] = [];
    const carregando: boolean[] = [];
    store.pedidos$.subscribe((valor) => pedidos.push([...valor]));
    store.carregando$.subscribe((valor) => carregando.push(valor));

    store.carregar({ status: 'pago', busca: 'ana' });

    expect(carregando.at(-1)).toBe(true);

    const req = http.expectOne('/api/pedidos?status=pago&busca=ana');
    expect(req.request.method).toBe('GET');

    req.flush([pedido(1, 'pago')]);

    expect(carregando.at(-1)).toBe(false);
    expect(pedidos.at(-1)).toHaveLength(1);
    expect(pedidos.at(-1)?.[0]?.status).toBe('pago');
    expect(store.snapshot()).toHaveLength(1);
  });

  it('expõe mensagem de erro e encerra o carregamento em caso de falha', () => {
    const erros: (string | null)[] = [];
    const carregando: boolean[] = [];
    store.erro$.subscribe((valor) => erros.push(valor));
    store.carregando$.subscribe((valor) => carregando.push(valor));

    store.carregar();

    const req = http.expectOne('/api/pedidos');
    req.flush({ mensagem: 'Falha interna' }, { status: 500, statusText: 'Server Error' });

    expect(carregando.at(-1)).toBe(false);
    expect(erros.at(-1)).toBeTruthy();
    expect(store.snapshot()).toEqual([]);
  });

  it('recarrega usando o último filtro aplicado', () => {
    store.carregar({ status: 'entregue' });
    http.expectOne('/api/pedidos?status=entregue').flush([]);

    store.recarregar();
    http.expectOne('/api/pedidos?status=entregue').flush([]);
  });

  it('registra, atualiza e limpa pedidos localmente', () => {
    store.registrar(pedido(10));
    expect(store.snapshot().map((p) => p.id)).toEqual([10]);

    store.atualizar(pedido(10, 'pago'));
    expect(store.snapshot()[0]?.status).toBe('pago');

    store.registrar(pedido(10, 'enviado'));
    expect(store.snapshot()).toHaveLength(1);

    store.limpar();
    expect(store.snapshot()).toEqual([]);
  });

  it('calcula o total de pedidos como stream derivado', () => {
    const totais: number[] = [];
    store.total$.subscribe((total) => totais.push(total));

    store.registrar(pedido(1));
    store.registrar(pedido(2));

    expect(totais.at(-1)).toBe(2);
  });
});
