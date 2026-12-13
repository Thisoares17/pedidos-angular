# Backend simulado

A aplicação não depende de um servidor para funcionar. O `mockApiInterceptor` implementa um backend REST completo dentro do navegador, sobre `localStorage`, atrás da mesma interface `HttpClient` que uma API real usaria.

## 1. Configuração

`src/environments/environment.ts`:

```ts
export const environment = {
  production: false,
  apiBaseUrl: '/api',
  useMockApi: true,
  mockLatencyMs: 220,
} as const;
```

- `apiBaseUrl`: prefixo de todas as chamadas.
- `useMockApi`: liga/desliga o interceptor. `false` faz as requisições seguirem para a rede.
- `mockLatencyMs`: latência artificial para simular rede e exercitar estados de carregamento. Nos testes é sobrescrita para `0`.

Para usar uma API real: troque `useMockApi` para `false`, ajuste `apiBaseUrl` e mantenha os mesmos contratos descritos abaixo.

## 2. Persistência

- Chave do "banco": `pedidos-app.db.v1` (`BANCO_STORAGE_KEY`).
- Estrutura: `{ produtos, pedidos, proximoProdutoId, proximoPedidoId }`.
- `lerBanco()` cria o seed na primeira execução e valida o formato ao ler.
- O cache em memória evita parse repetido; `salvarBanco()` atualiza cache e `localStorage`.
- `POST /api/demo/reset` apaga a chave e recria o seed.

Se o `localStorage` estiver indisponível (modo privado), o banco funciona apenas em memória durante a sessão.

## 3. Autenticação

### `POST /api/auth/login`

Corpo:

```json
{ "email": "cliente@pedidos.dev", "senha": "cliente123" }
```

Resposta `200`:

```json
{
  "token": "demo.<payload-base64>.assinatura-simulada",
  "usuario": { "id": 2, "nome": "Cliente Demonstração", "email": "cliente@pedidos.dev", "papel": "cliente" }
}
```

Payload do token (simulado):

```json
{ "sub": "cliente@pedidos.dev", "papel": "cliente", "exp": 1790000000000 }
```

- Validade: 8 horas.
- O token é lido por `lerToken()` em `core/utils/token.util.ts`.
- `authInterceptor` anexa `Authorization: Bearer <token>` em toda requisição.
- A assinatura **não é criptográfica**; é apenas um marcador de demonstração.

### Regras de autorização

| Situação | Resposta |
|---|---|
| Sem header `Authorization` | `401 Sessão ausente` |
| Token inválido/expirado | `401 Sessão expirada` |
| E-mail do token sem usuário | `401 Usuário não encontrado` |
| Papel diferente de `admin` em rota administrativa | `403 Apenas administradores...` |
| Cliente tentando acessar pedido de outro | `404 Pedido não encontrado` |
| Cliente tentando avançar status (exceto cancelar) | `403 Somente administradores avançam...` |

O `404` em recurso de outro dono é deliberado: evita vazar a existência do pedido.

## 4. Endpoints

### Produtos

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `GET` | `/api/produtos` | Pública | Lista produtos. Query: `busca`, `categoria` |
| `GET` | `/api/produtos/:id` | Pública | Obtém um produto |
| `POST` | `/api/produtos` | Admin | Cria produto (`201`) |
| `PATCH` | `/api/produtos/:id` | Admin | Atualiza produto |

Regras de listagem:

- `busca` é normalizada (sem acento, minúscula) e comparada com nome e descrição.
- `categoria` aceita `Eletrônicos`, `Livros`, `Casa`, `Games` ou `todas`.
- Ordenação alfabética com `localeCompare('pt-BR')`.

Validação de produto (`validarProduto`):

| Campo | Regra |
|---|---|
| `nome` | Texto não vazio |
| `descricao` | Texto não vazio |
| `categoria` | Uma das categorias válidas |
| `precoCentavos` | Inteiro > 0 |
| `estoque` | Inteiro ≥ 0 |
| `icone` | Opcional; padrão `📦` |
| `destaque` | Booleano; padrão `false` |

`PATCH` faz merge do corpo sobre o produto atual e revalida o objeto completo — não aceita atualização parcial inválida.

### Pedidos

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `GET` | `/api/pedidos` | Sessão | Lista pedidos do usuário (admin vê todos). Query: `status`, `busca` |
| `GET` | `/api/pedidos/:id` | Dono ou admin | Detalhe do pedido |
| `POST` | `/api/pedidos` | Sessão | Cria pedido (`201`) |
| `PATCH` | `/api/pedidos/:id/status` | Dono (cancelar) / admin (avançar) | Muda status |

Corpo de criação:

```json
{
  "cliente": { "nome": "...", "email": "...", "telefone": "..." },
  "endereco": "Rua ..., 120 — São Paulo/SP",
  "pagamento": "pix",
  "itens": [{ "produtoId": 1, "quantidade": 2 }]
}
```

Regras de criação:

1. Cliente, endereço (≥ 10 caracteres), pagamento e itens são validados.
2. Itens repetidos do mesmo produto são agregados por `Map`.
3. **Primeiro** todos os estoques são conferidos; se algum faltar, retorna `409` sem alterar nada.
4. **Depois** o estoque é baixado e o pedido é criado com status `pendente`.
5. O preço unitário é copiado do produto no momento da compra, preservando o histórico.

Corpo de mudança de status:

```json
{ "para": "pago" }
{ "para": "cancelado", "motivo": "Cliente desistiu" }
```

- `para` precisa ser um `StatusPedido` válido.
- A transição precisa existir em `TRANSICOES`.
- Cancelamento exige `motivo` com pelo menos 3 caracteres.
- Cancelar devolve os itens ao estoque.
- Cada mudança grava um evento em `historico`.

Transições permitidas:

```
pendente → pago | cancelado
pago     → enviado | cancelado
enviado  → entregue
entregue → (final)
cancelado→ (final)
```

### Demonstração

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `POST` | `/api/demo/reset` | Admin | Restaura produtos e pedidos do seed |

## 5. Erros

Formato padrão do corpo:

```json
{ "mensagem": "Estoque insuficiente para Fone Bluetooth Aurora." }
```

O `apiErrorInterceptor` converte `HttpErrorResponse` em `ApiError`:

```ts
export class ApiError extends Error {
  constructor(readonly status: number, mensagem: string) { ... }
}
```

A UI usa `mensagemDeErro(erro)` para obter um texto seguro, com fallback genérico. Nenhum componente faz parse manual de erro HTTP.

| Código | Uso |
|---|---|
| `400` | Corpo inválido, validação de campos, motivo ausente |
| `401` | Sessão ausente/expirada/credenciais inválidas |
| `403` | Autenticado sem permissão |
| `404` | Recurso inexistente ou de outro dono |
| `409` | Estoque insuficiente ou transição de status inválida |
| `201` | Produto/pedido criado |
| `200` | Leitura/atualização bem-sucedida |

## 6. Contrato para uma API real

Ao desligar o mock, os serviços já falam o contrato esperado:

| Serviço | Chamada | Resposta esperada |
|---|---|---|
| `AuthService.login` | `POST /auth/login` | `Sessao { token, usuario }` |
| `ProdutosService.listar` | `GET /produtos?busca=&categoria=` | `Produto[]` |
| `ProdutosService.obter` | `GET /produtos/:id` | `Produto` |
| `ProdutosService.criar` | `POST /produtos` | `Produto` |
| `ProdutosService.atualizar` | `PATCH /produtos/:id` | `Produto` |
| `PedidosService.listar` | `GET /pedidos?status=&busca=` | `Pedido[]` |
| `PedidosService.obter` | `GET /pedidos/:id` | `Pedido` |
| `PedidosService.criar` | `POST /pedidos` | `Pedido` |
| `PedidosService.mudarStatus` | `PATCH /pedidos/:id/status` | `Pedido` |
| `PedidosService.restaurarDemo` | `POST /demo/reset` | `{ mensagem }` |

Os tipos em `core/models` são a fonte de verdade do contrato. Recomendações para produção:

- Remover o endpoint de reset.
- Implementar autenticação real (OAuth2/OIDC ou sessão em cookie `HttpOnly`).
- Aplicar autorização no servidor, nunca confiar em guards do cliente.
- Versionar a API (`/api/v1`).
- Padronizar erros com `application/problem+json` ou o formato `{ mensagem }`.
- Adicionar paginação em listagens.

## 7. Avisos de segurança

O mock existe para avaliação e demonstração. Ele **não** é um limite de segurança:

- Credenciais demo estão no bundle (`demo-contas.ts`). Qualquer pessoa pode lê-las.
- O token é `base64` sem assinatura criptográfica e pode ser forjado no console.
- Toda a "autorização" roda no cliente e pode ser contornada.
- Dados ficam em `localStorage`, acessíveis a qualquer script da origem (risco de XSS).
- Não há proteção CSRF, rate limiting, auditoria ou concorrência entre usuários.

Em uma aplicação real, o cliente nunca deve ser a autoridade sobre permissões, preços, estoque ou transições de status.
