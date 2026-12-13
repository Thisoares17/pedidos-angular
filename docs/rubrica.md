# Aderência à rubrica

Este documento mapeia cada critério de avaliação para a evidência concreta no código. Ele complementa o [README](../README.md) e os demais documentos técnicos.

> **Sobre “módulos”:** o projeto usa Angular 22 **standalone**. NgModules foram substituídos por componentes independentes + rotas por feature carregadas com `loadChildren`. A modularidade exigida pela rubrica existe como **fronteiras de feature** (`features/*`), **core** e **shared**, com dependências explícitas e bundles separados no build. Essa escolha está justificada em [decisoes.md](./decisoes.md).

## 1. Aplicações básicas com Angular: configuração, data binding, diretivas e componentes

| Critério | Evidência | Como verificar |
|---|---|---|
| Projeto configurado com Angular CLI | `angular.json`, `package.json`, `src/main.ts`, `src/app/app.config.ts`; CLI 22.3.3, standalone e zoneless | `npm run build` |
| Componentes com organização de arquivos e responsabilidades | `features/*/*.page.ts/.html/.scss`; `shared/components/*`; `layout/app-shell/*`; `core/domain` separado da UI | Árvore em [README](../README.md#estrutura-do-projeto) |
| Data binding para apresentar e atualizar informações | Interpolação (`{{ produto().nome }}`), property binding (`[disabled]`, `[matBadge]`), event binding (`(click)`, `(adicionar)`), class/style binding (`[class.esgotado]`, `[class]`), e sincronização bidirecional via `formControlName` nos formulários reativos | `shared/components/produto-card`, `layout/app-shell/app-shell.html`, `features/checkout/checkout.page.html` |
| Diretivas e eventos para interatividade | Control flow `@if`, `@for`, `@switch`; diretivas `routerLink`, `routerLinkActive`, `matTooltip`, `matBadge`, `formControlName`; eventos de clique, input, submit e mudança de status | `features/catalogo/catalogo.page.html`, `features/pedidos/detalhe-pedido.page.html`, `layout/app-shell/app-shell.html` |

## 2. Componentes, serviços, comunicação e injeção de dependência

| Critério | Evidência | Como verificar |
|---|---|---|
| Componentes reutilizáveis e separação de responsabilidades | `ProdutoCard`, `StatusBadge`, `PageHeader`, `EmptyState`, `ResumoValores`, `MotivoCancelamentoDialog` em `shared/components`; páginas apenas orquestram | `shared/components/**` |
| Serviços centralizando lógica compartilhada | `AuthService`, `ProdutosService`, `PedidosService`, `NotificationService`, `LoadingService`; domínio puro em `core/domain` | `core/services`, `core/domain` |
| Injeção de dependência e comunicação | `providedIn: 'root'` + `inject()`; inputs/outputs entre pai e filho; `MatDialog` com retorno tipado; stores injetados | `core/services/pedidos.service.ts`, `shared/components/produto-card/produto-card.component.ts`, `features/pedidos/detalhe-pedido.page.ts` |
| Estrutura modular escalável | `core/` (infraestrutura), `shared/` (reuso), `features/` (telas), `layout/` (shell); cada feature tem `*.routes.ts` e é carregada sob demanda | `src/app/app.routes.ts`, build com lazy chunks |

## 3. Formulários reativos, APIs, RxJS e estado

| Critério | Evidência | Como verificar |
|---|---|---|
| Formulários reativos com validações | `FormBuilder.nonNullable`, `Validators.required/email/minLength/maxLength/requiredTrue`, validador customizado `telefoneBrasileiro`; mensagens de erro no template | `features/checkout/checkout.page.ts`, `features/admin/admin.page.ts`, `core/validators/telefone.validator.ts` |
| Integração com API via `HttpClient` | Serviços tipados com `get/post/patch`, `HttpParams`, ambiente configurável e interceptor mock | `core/services/*.ts`, `core/mock/mock-api.interceptor.ts` |
| RxJS e observables para fluxo assíncrono | `combineLatest` nos totais do checkout; `switchMap` nas requisições de pedidos; `debounceTime` na busca; `catchError`, `finalize`, `shareReplay`, `distinctUntilChanged` | `features/checkout/checkout.page.ts`, `core/state/orders.store.ts`, `features/pedidos/lista-pedidos.page.ts` |
| Gerenciamento de estado previsível | `CartStore` e `OrdersStore` com `BehaviorSubject` como fonte única e streams derivados; `AuthService` com sessão; signals para UI local | `core/state/*.ts`, `core/auth/auth.service.ts`, testes em `*.spec.ts` |

## 4. Rotas, UI responsiva, testes e documentação

| Critério | Evidência | Como verificar |
|---|---|---|
| Rotas dinâmicas, guards e lazy loading | `pedidos/:id` com `withComponentInputBinding`; `authGuard`, `adminGuard`, `carrinhoGuard`; `loadChildren` por feature e `loadComponent` por página | `src/app/app.routes.ts`, `core/guards/app.guards.ts`, `features/pedidos/pedidos.routes.ts` |
| UI consistente e responsiva | Angular Material 22 (toolbar, sidenav, cards, tabs, dialog, snackbar), tema violeta/laranja, `BreakpointObserver` em 959px, grids responsivos | `src/styles.scss`, `layout/app-shell/app-shell.ts`, `features/*/*.scss` |
| Testes unitários e de integração | 15 arquivos, 101 testes: domínio, stores, auth, guards, API simulada, pipe e componentes | `npm run test:ci`; detalhes em [testes.md](./testes.md) |
| Validação dos fluxos e documentação com crítica de IA | Testes automatizados + smoke test em runtime; documentação de arquitetura, backend, decisões, testes e uso de IA | [uso-de-ia.md](./uso-de-ia.md), [arquitetura.md](./arquitetura.md), [backend.md](./backend.md) |

## 5. Smoke test em runtime

Executado com `npm start` e navegação real no navegador:

| Fluxo | Resultado |
|---|---|
| Catálogo | 10 produtos renderizados, busca/filtro e estados de estoque |
| Rota protegida `/admin` sem sessão | Redireciona para `/login?returnUrl=%2Fadmin` com aviso |
| Login demo admin | Autentica e retorna para `/admin` |
| Guard de carrinho vazio em `/checkout` | Redireciona para `/catalogo` com aviso |
| Adicionar produto | Badge e resumo atualizam; item limitado ao estoque |
| Carrinho | Subtotal, frete e total no Pix calculados corretamente |
| Checkout | Validações bloqueiam envio incompleto; aceite obrigatório |
| Criar pedido | Pedido `#1005` criado, carrinho limpo, navegação para `/pedidos/1005` |
| Detalhe do pedido | Timeline, valores, dados de entrega e ações de status disponíveis |
| Console do navegador | Nenhum erro durante os fluxos |

## 6. Resultado dos comandos

```text
npm run build   → sucesso; inicial 615,69 kB; features em chunks separados
npm run test:ci → 15 arquivos, 101 testes, todos passando
```
