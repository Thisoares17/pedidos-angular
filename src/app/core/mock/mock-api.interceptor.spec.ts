import { HttpClient, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { apiErrorInterceptor } from '../http/api-error.interceptor';
import { ApiError } from '../models/api.model';
import type { Pedido } from '../models/pedido.model';
import type { Produto } from '../models/produto.model';
import type { Papel, Sessao } from '../models/usuario.model';
import { lerBanco, resetMockDb } from './mock-db';
import { mockApiInterceptor } from './mock-api.interceptor';

function token(email: string, papel: Papel): string {
  return `demo.${btoa(JSON.stringify({ sub: email, papel, exp: Date.now() + 60 * 60 * 1000 }))}.assinatura`;
}

function cabecalhos(email: string, papel: Papel): { headers: HttpHeaders } {
  return { headers: new HttpHeaders({ Authorization: `Bearer ${token(email, papel)}` }) };
}

const CLIENTE = cabecalhos('cliente@pedidos.dev', 'cliente');
const ADMIN = cabecalhos('admin@pedidos.dev', 'admin');

const NOVO_PRODUTO = {
  nome: 'Produto de teste',
  descricao: 'Criado pelo teste de integração',
  categoria: 'Casa',
  precoCentavos: 4590,
  estoque: 8,
  icone: '🧪',
  destaque: false,
};

const NOVO_PEDIDO = {
  cliente: {
    nome: 'Cliente Teste',
    email: 'cliente@pedidos.dev',
    telefone: '(11) 99999-0000',
  },
  endereco: 'Rua das Palmeiras, 120 — São Paulo/SP',
  pagamento: 'pix' as const,
  itens: [{ produtoId: 1, quantidade: 2 }],
};

describe('mockApiInterceptor (integração do backend simulado)', () => {
  let http: HttpClient;
  let latenciaOriginal: number;

  beforeAll(() => {
    const ambiente = environment as unknown as { mockLatencyMs: number };
    latenciaOriginal = ambiente.mockLatencyMs;
    ambiente.mockLatencyMs = 0;
  });

  afterAll(() => {
    (environment as unknown as { mockLatencyMs: number }).mockLatencyMs = latenciaOriginal;
  });

  beforeEach(() => {
    localStorage.clear();
    resetMockDb();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor, mockApiInterceptor])),
      ],
    });
    http = TestBed.inject(HttpClient);
  });

  describe('autenticação', () => {
    it('autentica credenciais válidas e devolve sessão', async () => {
      const sessao = await firstValueFrom(
        http.post<Sessao>('/api/auth/login', {
          email: 'admin@pedidos.dev',
          senha: 'admin123',
        }),
      );

      expect(sessao.usuario.papel).toBe('admin');
      expect(sessao.usuario.email).toBe('admin@pedidos.dev');
      expect(sessao.token.startsWith('demo.')).toBe(true);
    });

    it('rejeita credenciais inválidas com erro normalizado', async () => {
      const requisicao = firstValueFrom(
        http.post('/api/auth/login', { email: 'admin@pedidos.dev', senha: 'senha-errada' }),
      );

      await expect(requisicao).rejects.toBeInstanceOf(ApiError);
      await expect(requisicao).rejects.toMatchObject({ status: 401 });
    });

    it('exige e-mail e senha no corpo', async () => {
      const requisicao = firstValueFrom(http.post('/api/auth/login', { email: 'x' }));

      await expect(requisicao).rejects.toMatchObject({ status: 400 });
    });
  });

  describe('produtos', () => {
    it('lista o seed público de produtos', async () => {
      const produtos = await firstValueFrom(http.get<Produto[]>('/api/produtos'));

      expect(produtos).toHaveLength(10);
      expect(produtos[0]?.nome).toBe('Caneca Térmica 500ml');
    });

    it('filtra por categoria e busca sem acentos', async () => {
      const games = await firstValueFrom(http.get<Produto[]>('/api/produtos?categoria=Games'));
      expect(games).toHaveLength(2);

      const busca = await firstValueFrom(http.get<Produto[]>('/api/produtos?busca=teclado'));
      expect(busca).toHaveLength(1);
      expect(busca[0]?.nome).toContain('Teclado');

      const semAcento = await firstValueFrom(
        http.get<Produto[]>('/api/produtos?busca=luminaria'),
      );
      expect(semAcento).toHaveLength(1);
      expect(semAcento[0]?.nome).toContain('Luminária');
    });

    it('bloqueia criação por clientes e permite por administradores', async () => {
      const negado = firstValueFrom(
        http.post('/api/produtos', NOVO_PRODUTO, { ...CLIENTE }),
      );
      await expect(negado).rejects.toMatchObject({ status: 403 });

      const criado = await firstValueFrom(
        http.post<Produto>('/api/produtos', NOVO_PRODUTO, { ...ADMIN }),
      );
      expect(criado.id).toBe(11);
      expect(criado.nome).toBe(NOVO_PRODUTO.nome);

      const produtos = await firstValueFrom(http.get<Produto[]>('/api/produtos'));
      expect(produtos).toHaveLength(11);
    });

    it('valida o payload de produto', async () => {
      const requisicao = firstValueFrom(
        http.post('/api/produtos', { ...NOVO_PRODUTO, precoCentavos: 0 }, { ...ADMIN }),
      );

      await expect(requisicao).rejects.toMatchObject({ status: 400 });
    });

    it('atualiza o estoque via PATCH administrativo', async () => {
      const atualizado = await firstValueFrom(
        http.patch<Produto>('/api/produtos/1', { estoque: 1 }, { ...ADMIN }),
      );

      expect(atualizado.estoque).toBe(1);
      expect(lerBanco().produtos.find((p) => p.id === 1)?.estoque).toBe(1);
    });

    it('retorna 404 para produto inexistente', async () => {
      const requisicao = firstValueFrom(http.get('/api/produtos/999'));

      await expect(requisicao).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('pedidos', () => {
    it('exige autenticação', async () => {
      const requisicao = firstValueFrom(http.get('/api/pedidos'));

      await expect(requisicao).rejects.toMatchObject({ status: 401 });
    });

    it('lista os pedidos do cliente autenticado', async () => {
      const pedidos = await firstValueFrom(http.get<Pedido[]>('/api/pedidos', { ...CLIENTE }));

      expect(pedidos).toHaveLength(5);
      expect(pedidos.map((p) => p.id)).toEqual([1004, 1003, 1002, 1001, 1000]);
    });

    it('filtra por status', async () => {
      const pagos = await firstValueFrom(
        http.get<Pedido[]>('/api/pedidos?status=pago', { ...CLIENTE }),
      );

      expect(pagos).toHaveLength(1);
      expect(pagos[0]?.id).toBe(1003);
    });

    it('cria pedido, baixa estoque e registra o dono', async () => {
      const criado = await firstValueFrom(
        http.post<Pedido>('/api/pedidos', NOVO_PEDIDO, { ...CLIENTE }),
      );

      expect(criado.id).toBe(1005);
      expect(criado.status).toBe('pendente');
      expect(criado.usuarioEmail).toBe('cliente@pedidos.dev');
      expect(criado.itens[0]).toMatchObject({
        produtoId: 1,
        quantidade: 2,
        precoUnitarioCentavos: 24990,
      });

      const produto = await firstValueFrom(http.get<Produto>('/api/produtos/1'));
      expect(produto.estoque).toBe(10);

      const pedidos = await firstValueFrom(http.get<Pedido[]>('/api/pedidos', { ...CLIENTE }));
      expect(pedidos).toHaveLength(6);
      expect(pedidos[0]?.id).toBe(1005);
    });

    it('impede compra acima do estoque', async () => {
      const requisicao = firstValueFrom(
        http.post(
          '/api/pedidos',
          { ...NOVO_PEDIDO, itens: [{ produtoId: 9, quantidade: 1 }] },
          { ...CLIENTE },
        ),
      );

      await expect(requisicao).rejects.toMatchObject({ status: 409 });
      await expect(requisicao).rejects.toThrow(/Estoque insuficiente/);
    });

    it('valida os dados de entrega', async () => {
      const requisicao = firstValueFrom(
        http.post('/api/pedidos', { ...NOVO_PEDIDO, endereco: 'curto' }, { ...CLIENTE }),
      );

      await expect(requisicao).rejects.toMatchObject({ status: 400 });
    });

    it('permite cancelamento com motivo e devolve o estoque', async () => {
      const cancelado = await firstValueFrom(
        http.patch<Pedido>(
          '/api/pedidos/1004/status',
          { para: 'cancelado', motivo: 'Desisti da compra' },
          { ...CLIENTE },
        ),
      );

      expect(cancelado.status).toBe('cancelado');
      expect(cancelado.motivoCancelamento).toBe('Desisti da compra');
      expect(cancelado.historico.at(-1)?.descricao).toContain('Desisti da compra');

      const produto = await firstValueFrom(http.get<Produto>('/api/produtos/1'));
      expect(produto.estoque).toBe(13);

      const caneca = await firstValueFrom(http.get<Produto>('/api/produtos/6'));
      expect(caneca.estoque).toBe(37);
    });

    it('exige motivo com pelo menos 3 caracteres no cancelamento', async () => {
      const requisicao = firstValueFrom(
        http.patch('/api/pedidos/1004/status', { para: 'cancelado', motivo: 'ab' }, { ...CLIENTE }),
      );

      await expect(requisicao).rejects.toMatchObject({ status: 400 });
    });

    it('bloqueia avanço de status por clientes', async () => {
      const requisicao = firstValueFrom(
        http.patch('/api/pedidos/1004/status', { para: 'pago' }, { ...CLIENTE }),
      );

      await expect(requisicao).rejects.toMatchObject({ status: 403 });
    });

    it('permite que administradores avancem o status respeitando as transições', async () => {
      const pago = await firstValueFrom(
        http.patch<Pedido>('/api/pedidos/1004/status', { para: 'pago' }, { ...ADMIN }),
      );
      expect(pago.status).toBe('pago');

      const invalido = firstValueFrom(
        http.patch('/api/pedidos/1004/status', { para: 'entregue' }, { ...ADMIN }),
      );
      await expect(invalido).rejects.toMatchObject({ status: 409 });
    });

    it('retorna 404 para pedido inexistente', async () => {
      const requisicao = firstValueFrom(
        http.get('/api/pedidos/9999', { ...CLIENTE }),
      );

      await expect(requisicao).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('reset da demonstração', () => {
    it('é restrito a administradores', async () => {
      const negado = firstValueFrom(http.post('/api/demo/reset', {}, { ...CLIENTE }));
      await expect(negado).rejects.toMatchObject({ status: 403 });

      const resposta = await firstValueFrom(
        http.post<{ mensagem: string }>('/api/demo/reset', {}, { ...ADMIN }),
      );
      expect(resposta.mensagem).toContain('restaurados');
    });
  });

  it('retorna 404 para rotas simuladas desconhecidas', async () => {
    const requisicao = firstValueFrom(http.get('/api/inexistente'));

    await expect(requisicao).rejects.toMatchObject({ status: 404 });
  });
});
