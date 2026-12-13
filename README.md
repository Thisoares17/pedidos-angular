# Pedidos · Aplicação Angular

Aplicação de gestão de pedidos construída com Angular 22 standalone, RxJS e Angular Material. Ela cobre o ciclo completo de compra — catálogo, carrinho, checkout, acompanhamento de pedidos, dashboard e administração — sobre um backend REST simulado por interceptor HTTP, sem depender de servidor externo.

O projeto evoluiu do módulo TypeScript de regras de negócio preservado em [`legado/typescript-cli`](./legado/typescript-cli), reaproveitando o domínio original: valores em centavos, desconto de 5% no Pix, frete grátis a partir de R$ 200 e fluxo controlado de status.

---

## Visão geral

| Item | Valor |
|---|---|
| Framework | Angular 22 · standalone · zoneless |
| Linguagem | TypeScript 6 (strict + strictTemplates) |
| Estado | RxJS (`BehaviorSubject` + streams derivados) e signals para UI local |
| UI | Angular Material 22, tema violeta/laranja, layout responsivo |
| Backend | API REST simulada (`mockApiInterceptor`) persistida em `localStorage` |
| Testes | Vitest 5 + jsdom — **15 arquivos, 101 testes** |
| Build | `ng build` com lazy loading por feature |

### Funcionalidades

- **Catálogo** com busca textual, filtro por categoria, destaque de produtos e controle de estoque.
- **Carrinho** em memória com quantidade limitada ao estoque, resumo de valores e badge no cabeçalho.
- **Checkout** com formulário reativo, validações, telefone brasileiro, Pix/cartão/boleto e cálculo de desconto/frete em tempo real.
- **Pedidos** com lista filtrável, rota dinâmica de detalhe, timeline de status e transições permitidas.
- **Dashboard** com faturamento, ticket médio, pedidos por status e produtos mais vendidos.
- **Administração** para criar/editar produtos e avançar status de pedidos (restrita a admin).
- **Autenticação** demo com sessão persistida, guards de rota e expiração de token.
- **Responsividade** com toolbar fixa, sidenav `side` no desktop e `over` no mobile.

---

## Como rodar

Pré-requisitos: Node.js 20+ e npm.

```bash
npm install
npm start          # http://localhost:4200
```

A aplicação já sobe com a API simulada (`environment.useMockApi = true`), portanto não é necessário configurar banco ou servidor.

### Contas de demonstração

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@pedidos.dev` | `admin123` |
| Cliente | `cliente@pedidos.dev` | `cliente123` |

O cliente já nasce com cinco pedidos de exemplo em todos os status. Os dados ficam em `localStorage` na chave `pedidos-app.db.v1`; o botão **Restaurar demonstração** no painel administrativo recria o seed.

### Scripts

| Script | O que faz |
|---|---|
| `npm start` | Servidor de desenvolvimento em `http://localhost:4200` |
| `npm run build` | Build de produção em `dist/` com budgets configurados |
| `npm run watch` | Build contínuo em modo desenvolvimento |
| `npm test` | Testes unitários/integração com Vitest em modo watch |
| `npm run test:ci` | Testes uma vez e encerra (usado em CI) |
| `npm run format` | Formata o código com Prettier |
| `npm run format:check` | Verifica formatação sem alterar arquivos |

> No Windows com ExecutionPolicy restritiva, use `cmd /c "npm test -- --watch=false"` caso o `npm.ps1` esteja bloqueado.

---

## Estrutura do projeto

```
src/
├── app/
│   ├── core/                  # Domínio e infraestrutura reutilizável
│   │   ├── auth/              # AuthService e contas demo
│   │   ├── domain/            # Regras puras: totais, frete, transições, dashboard
│   │   ├── guards/            # authGuard, adminGuard, carrinhoGuard
│   │   ├── http/              # Interceptors de token, erro e loading
│   │   ├── mock/              # Backend REST simulado + seed
│   │   ├── models/            # Contratos de produto, pedido, carrinho, usuário
│   │   ├── services/          # ProdutosService, PedidosService, notificações
│   │   ├── state/             # CartStore, OrdersStore, LoadingService
│   │   ├── utils/             # Formatadores, token, normalização
│   │   └── validators/        # Validador de telefone brasileiro
│   ├── features/              # Módulos de tela carregados sob demanda
│   │   ├── catalogo/  carrinho/  checkout/
│   │   ├── pedidos/   dashboard/ admin/
│   │   ├── auth/      nao-encontrado/
│   ├── layout/app-shell/      # Toolbar, sidenav e rodapé responsivos
│   ├── shared/                # Componentes e pipe reutilizáveis
│   ├── app.config.ts          # Providers globais e interceptors
│   ├── app.routes.ts          # Rotas raiz com lazy loading e guards
│   └── app.ts                 # Componente raiz
├── environments/environment.ts
├── styles.scss                # Tema Material e estilos globais
└── test-setup.ts              # Polyfills do jsdom para testes
```

### Fluxo de dados em uma compra

```
ProdutoCard (evento) → CartStore (BehaviorSubject)
        ↓ resumo$ / totais$
CheckoutPage (formulário reativo)
        ↓ PedidosService.criar()
authInterceptor → apiErrorInterceptor → loadingInterceptor → mockApiInterceptor
        ↓ HTTP 201 (pedido)
OrdersStore.registrar() → navega para /pedidos/:id
```

---

## Cobertura do enunciado

| Tópico | Onde aparece |
|---|---|
| 1. Estrutura, componentes e data binding | `app-shell`, páginas por feature, interpolação, property/event binding e `@if`/`@for` |
| 2. Componentes reutilizáveis e comunicação | `ProdutoCard`, `StatusBadge`, `PageHeader`, `EmptyState`, `ResumoValores`, diálogo de cancelamento |
| 3. Serviços, DI e arquitetura modular | Serviços `providedIn: 'root'`, `inject()`, core/shared/features, interceptors |
| 4. Formulários reativos + API | `CheckoutPage` e `AdminPage` com `FormBuilder`, validadores e `HttpClient` |
| 5. RxJS e estado | `CartStore`, `OrdersStore`, `AuthService`, `combineLatest`, `switchMap`, `shareReplay` |
| 6. Rotas, guards e lazy loading | `app.routes.ts`, `loadChildren`, `loadComponent`, `:id`, `authGuard`/`adminGuard`/`carrinhoGuard` |
| 7. Material e responsividade | Toolbar, sidenav, cards, tabs, dialogs, snackbar e breakpoints |
| 8. Testes | 101 testes em 15 arquivos (domínio, stores, guards, API simulada, componentes) |
| 9. Uso crítico de IA | Registro e análise em [`docs/uso-de-ia.md`](./docs/uso-de-ia.md) |

---

## Documentação técnica

- [Aderência à rubrica](./docs/rubrica.md) — cada critério de avaliação mapeado para a evidência no código.
- [Arquitetura](./docs/arquitetura.md) — camadas, componentes, DI, estado, rotas e responsividade.
- [Backend simulado](./docs/backend.md) — endpoints, autenticação, erros e contrato para API real.
- [Decisões e trade-offs](./docs/decisoes.md) — performance, segurança, boas práticas e riscos aceitos.
- [Uso de IA](./docs/uso-de-ia.md) — prompts, sugestões aceitas/rejeitadas, erros encontrados e análise crítica.
- [Testes](./docs/testes.md) — estratégia, suítes, como executar e lacunas conhecidas.

---

## Limitações conhecidas

- A API é **simulada no navegador**; os dados existem apenas no `localStorage` daquele dispositivo e não há concorrência real entre usuários.
- Credenciais e token são de demonstração. Em produção, autenticação e autorização pertencem ao servidor.
- O carrinho não é persistido entre recarregamentos (proposital, para manter o estado simples e previsível).
- Não há testes e2e; a cobertura é unitária e de integração da camada HTTP simulada.
# pedidos-angular
