import {
  HttpErrorResponse,
  type HttpEvent,
  type HttpInterceptorFn,
  type HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { delay, mergeMap, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CONTAS_DEMO } from '../auth/demo-contas';
import {
  FORMAS_PAGAMENTO,
  STATUS_PEDIDO,
  type FormaPagamento,
  type ItemPedido,
  type MudancaStatus,
  type NovoPedido,
  type Pedido,
  type StatusPedido,
} from '../models/pedido.model';
import type { Categoria, Produto } from '../models/produto.model';
import { CATEGORIAS } from '../models/produto.model';
import type { Sessao, TokenPayload, Usuario } from '../models/usuario.model';
import { descricaoTransicao, podeTransicionar } from '../domain/pedido.domain';
import { normalizarTexto } from '../utils/formatadores.util';
import { lerToken } from '../utils/token.util';
import { BANCO_STORAGE_KEY, lerBanco, resetMockDb, salvarBanco, type Banco } from './mock-db';

const USUARIOS: readonly Usuario[] = CONTAS_DEMO.map((conta, indice) => ({
  id: indice + 1,
  nome: conta.nome,
  email: conta.email,
  papel: conta.papel,
}));

const VALIDADE_TOKEN_MS = 8 * 60 * 60 * 1000;

function resposta(status: number, body: unknown, url: string): Observable<HttpEvent<unknown>> {
  return of(new HttpResponse({ status, body, url }));
}

function falha(status: number, mensagem: string, url: string): never {
  throw new HttpErrorResponse({ status, error: { mensagem }, url });
}

function gerarToken(usuario: Usuario): string {
  const payload: TokenPayload = {
    sub: usuario.email,
    papel: usuario.papel,
    exp: Date.now() + VALIDADE_TOKEN_MS,
  };
  return `demo.${btoa(JSON.stringify(payload))}.assinatura-simulada`;
}

function objeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function texto(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function inteiro(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 0;
}

function exigirSessao(req: HttpRequest<unknown>): Usuario {
  const autorizacao = req.headers.get('Authorization');
  if (!autorizacao?.startsWith('Bearer ')) {
    falha(401, 'Sessão ausente. Entre novamente.', req.url);
  }
  const payload = lerToken(autorizacao.slice('Bearer '.length));
  if (!payload || payload.exp <= Date.now()) {
    falha(401, 'Sessão expirada. Entre novamente.', req.url);
  }
  const usuario = USUARIOS.find((candidato) => candidato.email === payload.sub);
  if (!usuario) falha(401, 'Usuário não encontrado.', req.url);
  return usuario;
}

function exigirAdmin(req: HttpRequest<unknown>): Usuario {
  const usuario = exigirSessao(req);
  if (usuario.papel !== 'admin') {
    falha(403, 'Apenas administradores podem executar esta ação.', req.url);
  }
  return usuario;
}

function exigirDonoOuAdmin(req: HttpRequest<unknown>, pedido: Pedido, usuario: Usuario): void {
  if (usuario.papel !== 'admin' && pedido.usuarioEmail !== usuario.email) {
    // 404 evita revelar a existência de pedidos de outros clientes.
    falha(404, 'Pedido não encontrado.', req.url);
  }
}

function validarProduto(corpo: Record<string, unknown>, req: HttpRequest<unknown>): Omit<Produto, 'id'> {
  const { nome, descricao, categoria, precoCentavos, estoque, icone, destaque } = corpo;
  if (!texto(nome)) falha(400, 'Informe o nome do produto.', req.url);
  if (!texto(descricao)) falha(400, 'Informe a descrição do produto.', req.url);
  if (!texto(categoria) || !CATEGORIAS.includes(categoria as Categoria)) {
    falha(400, 'Categoria inválida.', req.url);
  }
  if (!inteiro(precoCentavos) || precoCentavos <= 0) {
    falha(400, 'O preço deve ser maior que zero.', req.url);
  }
  if (!inteiro(estoque)) falha(400, 'O estoque não pode ser negativo.', req.url);

  return {
    nome: nome.trim(),
    descricao: descricao.trim(),
    categoria: categoria as Categoria,
    precoCentavos,
    estoque,
    icone: texto(icone) ? icone : '📦',
    destaque: destaque === true,
  };
}

function validarNovoPedido(corpo: Record<string, unknown>, req: HttpRequest<unknown>): NovoPedido {
  const { cliente, endereco, pagamento, itens } = corpo;
  if (!objeto(cliente) || !texto(cliente['nome']) || !texto(cliente['email']) || !texto(cliente['telefone'])) {
    falha(400, 'Dados do cliente incompletos.', req.url);
  }
  if (!texto(endereco) || endereco.trim().length < 10) {
    falha(400, 'Informe um endereço de entrega válido.', req.url);
  }
  if (!texto(pagamento) || !FORMAS_PAGAMENTO.includes(pagamento as FormaPagamento)) {
    falha(400, 'Forma de pagamento inválida.', req.url);
  }
  if (!Array.isArray(itens) || itens.length === 0) {
    falha(400, 'O pedido precisa ter pelo menos um item.', req.url);
  }

  const linhas = itens.map((linha: unknown) => {
    if (!objeto(linha) || !inteiro(linha['produtoId']) || !inteiro(linha['quantidade']) || linha['quantidade'] <= 0) {
      falha(400, 'Item de pedido inválido.', req.url);
    }
    return { produtoId: linha['produtoId'], quantidade: linha['quantidade'] };
  });

  return {
    cliente: {
      nome: cliente['nome'].trim(),
      email: cliente['email'].trim().toLowerCase(),
      telefone: cliente['telefone'].trim(),
    },
    endereco: endereco.trim(),
    pagamento: pagamento as FormaPagamento,
    itens: linhas,
  };
}

function rotear(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
  const url = new URL(req.url, 'http://localhost');
  const partes = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const banco = lerBanco();

  if (partes[0] === 'auth' && partes[1] === 'login' && req.method === 'POST') {
    if (!objeto(req.body)) falha(400, 'Informe e-mail e senha.', req.url);
    const corpo = req.body;
    if (!texto(corpo['email']) || !texto(corpo['senha'])) {
      falha(400, 'Informe e-mail e senha.', req.url);
    }
    const email = corpo['email'].trim().toLowerCase();
    const conta = CONTAS_DEMO.find(
      (candidata) => candidata.email.toLowerCase() === email && candidata.senha === corpo['senha'],
    );
    if (!conta) falha(401, 'E-mail ou senha inválidos.', req.url);
    const usuario = USUARIOS.find((candidato) => candidato.email === conta.email);
    if (!usuario) falha(401, 'Usuário não encontrado.', req.url);

    const sessao: Sessao = { token: gerarToken(usuario), usuario };
    return resposta(200, sessao, req.url);
  }

  if (partes[0] === 'produtos') {
    if (req.method === 'GET' && partes.length === 1) {
      const busca = normalizarTexto(url.searchParams.get('busca') ?? '');
      const categoria = url.searchParams.get('categoria') ?? 'todas';
      const produtos = banco.produtos
        .filter((produto) => categoria === 'todas' || produto.categoria === categoria)
        .filter(
          (produto) =>
            busca.length === 0 ||
            normalizarTexto(produto.nome).includes(busca) ||
            normalizarTexto(produto.descricao).includes(busca),
        )
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      return resposta(200, produtos, req.url);
    }

    if (req.method === 'GET' && partes.length === 2) {
      const id = Number(partes[1]);
      const produto = banco.produtos.find((candidato) => candidato.id === id);
      if (!produto) falha(404, 'Produto não encontrado.', req.url);
      return resposta(200, produto, req.url);
    }

    if (req.method === 'POST' && partes.length === 1) {
      exigirAdmin(req);
      if (!objeto(req.body)) falha(400, 'Corpo inválido.', req.url);
      const novo = validarProduto(req.body, req);
      const produto: Produto = { ...novo, id: banco.proximoProdutoId++ };
      banco.produtos.push(produto);
      salvarBanco(banco);
      return resposta(201, produto, req.url);
    }

    if (req.method === 'PATCH' && partes.length === 2) {
      exigirAdmin(req);
      const id = Number(partes[1]);
      const indice = banco.produtos.findIndex((candidato) => candidato.id === id);
      if (indice < 0) falha(404, 'Produto não encontrado.', req.url);
      if (!objeto(req.body)) falha(400, 'Corpo inválido.', req.url);

      const atual = banco.produtos[indice]!;
      const mesclado = { ...atual, ...req.body };
      const validado = validarProduto(mesclado, req);
      const atualizado: Produto = { ...validado, id };
      banco.produtos[indice] = atualizado;
      salvarBanco(banco);
      return resposta(200, atualizado, req.url);
    }
  }

  if (partes[0] === 'pedidos') {
    const usuario = exigirSessao(req);

    if (req.method === 'GET' && partes.length === 1) {
      const status = url.searchParams.get('status') ?? 'todos';
      const busca = normalizarTexto(url.searchParams.get('busca') ?? '');
      const pedidos = banco.pedidos
        .filter((pedido) => usuario.papel === 'admin' || pedido.usuarioEmail === usuario.email)
        .filter((pedido) => status === 'todos' || pedido.status === status)
        .filter(
          (pedido) =>
            busca.length === 0 ||
            String(pedido.id).includes(busca) ||
            normalizarTexto(pedido.cliente.nome).includes(busca) ||
            normalizarTexto(pedido.cliente.email).includes(busca),
        )
        .sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime());
      return resposta(200, pedidos, req.url);
    }

    if (req.method === 'GET' && partes.length === 2) {
      const id = Number(partes[1]);
      const pedido = banco.pedidos.find((candidato) => candidato.id === id);
      if (!pedido) falha(404, 'Pedido não encontrado.', req.url);
      exigirDonoOuAdmin(req, pedido, usuario);
      return resposta(200, pedido, req.url);
    }

    if (req.method === 'POST' && partes.length === 1) {
      if (!objeto(req.body)) falha(400, 'Corpo inválido.', req.url);
      const novo = validarNovoPedido(req.body, req);

      const quantidades = new Map<number, number>();
      for (const linha of novo.itens) {
        quantidades.set(linha.produtoId, (quantidades.get(linha.produtoId) ?? 0) + linha.quantidade);
      }

      // Primeiro confere tudo. Só depois baixa o estoque (atomicidade lógica).
      const itens: ItemPedido[] = [];
      for (const [produtoId, quantidade] of quantidades) {
        const produto = banco.produtos.find((candidato) => candidato.id === produtoId);
        if (!produto) falha(400, `Produto ${produtoId} não encontrado.`, req.url);
        if (produto.estoque < quantidade) {
          falha(409, `Estoque insuficiente para ${produto.nome}.`, req.url);
        }
        itens.push({
          produtoId,
          nome: produto.nome,
          icone: produto.icone,
          precoUnitarioCentavos: produto.precoCentavos,
          quantidade,
        });
      }

      for (const linha of itens) {
        banco.produtos = banco.produtos.map((produto) =>
          produto.id === linha.produtoId
            ? { ...produto, estoque: produto.estoque - linha.quantidade }
            : produto,
        );
      }

      const agora = new Date().toISOString();
      const pedido: Pedido = {
        id: banco.proximoPedidoId++,
        cliente: novo.cliente,
        endereco: novo.endereco,
        pagamento: novo.pagamento,
        itens,
        status: 'pendente',
        criadoEm: agora,
        historico: [
          { status: 'pendente', em: agora, descricao: descricaoTransicao('pendente') },
        ],
        usuarioEmail: usuario.email,
      };
      banco.pedidos.push(pedido);
      salvarBanco(banco);
      return resposta(201, pedido, req.url);
    }

    if (req.method === 'PATCH' && partes.length === 3 && partes[2] === 'status') {
      const id = Number(partes[1]);
      const pedido = banco.pedidos.find((candidato) => candidato.id === id);
      if (!pedido) falha(404, 'Pedido não encontrado.', req.url);
      exigirDonoOuAdmin(req, pedido, usuario);

      if (!objeto(req.body) || !texto(req.body['para'])) {
        falha(400, 'Informe o novo status.', req.url);
      }
      const para = req.body['para'] as StatusPedido;
      if (!STATUS_PEDIDO.includes(para)) falha(400, 'Status inválido.', req.url);
      if (!podeTransicionar(pedido.status, para)) {
        falha(409, `Não é possível ir de "${pedido.status}" para "${para}".`, req.url);
      }
      if (usuario.papel !== 'admin' && para !== 'cancelado') {
        falha(403, 'Somente administradores avançam o status do pedido.', req.url);
      }

      const motivo = texto(req.body['motivo']) ? req.body['motivo'].trim() : undefined;
      if (para === 'cancelado' && (!motivo || motivo.length < 3)) {
        falha(400, 'Informe o motivo do cancelamento.', req.url);
      }

      if (para === 'cancelado') {
        for (const linha of pedido.itens) {
          banco.produtos = banco.produtos.map((produto) =>
            produto.id === linha.produtoId
              ? { ...produto, estoque: produto.estoque + linha.quantidade }
              : produto,
          );
        }
      }

      const mudanca: MudancaStatus = { para, motivo };
      const atualizado: Pedido = {
        ...pedido,
        status: para,
        motivoCancelamento: para === 'cancelado' ? motivo : pedido.motivoCancelamento,
        historico: [
          ...pedido.historico,
          {
            status: para,
            em: new Date().toISOString(),
            descricao:
              para === 'cancelado' && motivo
                ? `Pedido cancelado: ${motivo}`
                : descricaoTransicao(mudanca.para),
          },
        ],
      };
      const indice = banco.pedidos.findIndex((candidato) => candidato.id === id);
      banco.pedidos[indice] = atualizado;
      salvarBanco(banco);
      return resposta(200, atualizado, req.url);
    }
  }

  if (partes[0] === 'demo' && partes[1] === 'reset' && req.method === 'POST') {
    exigirAdmin(req);
    resetMockDb();
    return resposta(200, { mensagem: 'Dados de demonstração restaurados.' }, req.url);
  }

  return falha(404, `Rota simulada não encontrada: ${req.method} ${url.pathname}`, req.url);
}

/**
 * Backend REST simulado. Ele fica no fim da cadeia de interceptors e só é
 * acionado quando `environment.useMockApi` é true.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  const interceptar =
    environment.useMockApi && req.url.startsWith(environment.apiBaseUrl);

  if (!interceptar) return next(req);

  return of(null).pipe(
    delay(environment.mockLatencyMs),
    mergeMap(() => {
      try {
        return rotear(req);
      } catch (erro) {
        return throwError(() => erro);
      }
    }),
  );
};

export { USUARIOS as USUARIOS_MOCK, BANCO_STORAGE_KEY };
