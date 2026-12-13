# Arquitetura

## 1. Visão em camadas

A aplicação segue uma separação em três camadas, com dependências apontando sempre para dentro (UI → estado/serviços → domínio/contratos):

```
┌───────────────────────────────────────────────────────────┐
│ features/  ·  layout/  ·  shared/                         │
│ Páginas, componentes de apresentação e shell              │
├───────────────────────────────────────────────────────────┤
│ core/state · core/services · core/auth · core/guards      │
│ Orquestração de estado, chamadas HTTP e regras de sessão  │
├───────────────────────────────────────────────────────────┤
│ core/domain · core/models · core/utils                    │
│ Regras puras e contratos, sem dependência de Angular      │
└───────────────────────────────────────────────────────────┘
```

O domínio (`core/domain`) é TypeScript puro: recebe dados, devolve dados. Isso permite testar totais, frete, descontos e transições de status sem `TestBed`, e permite que a UI, os stores e a API simulada compartilhem exatamente a mesma regra.

## 2. Organização por feature

Cada tela é uma feature autossuficiente com sua própria definição de rotas:

```
features/catalogo/
├── catalogo.page.ts / .html / .scss
├── catalogo.routes.ts
features/checkout/
├── checkout.page.ts / .html / .scss
├── checkout.page.spec.ts
├── checkout.routes.ts
```

Convenções adotadas:

- `*.page.ts` para componentes roteáveis.
- `*.routes.ts` exportando uma constante `XXX_ROUTES`.
- Lógica de negócio nunca fica na página; ela chama domínio, serviços ou stores.
- Componentes genuinamente reutilizáveis vão para `shared/`; o que é específico permanece na feature.

## 3. Componentes e comunicação

| Componente | Papel | Comunicação |
|---|---|---|
| `AppShell` | Toolbar, sidenav, menu do usuário, loading global | Consome stores/sinais; `RouterOutlet` para as páginas |
| `ProdutoCardComponent` | Cartão de produto do catálogo | `input.required<Produto>`, `input(quantidade)`, `output<Produto>` |
| `StatusBadgeComponent` | Selo visual de status | `input` do status + classe dinâmica |
| `PageHeaderComponent` | Cabeçalho de página com título e ações | `input` de título/subtítulo e projeção de conteúdo |
| `EmptyStateComponent` | Estado vazio padronizado | `input` de ícone/título/mensagem e `output` de ação |
| `ResumoValoresComponent` | Subtotal, desconto, frete e total | `input` de totais já calculados |
| `MotivoCancelamentoDialog` | Coleta do motivo de cancelamento | `MatDialog` com `MatDialogRef` |

A comunicação segue o padrão Angular moderno:

- **Pai → filho:** `input()` / `input.required()`.
- **Filho → pai:** `output()` com `emit()`.
- **Serviços compartilhados:** stores injetados, sem `EventEmitter` global.
- **Diálogos:** retorno tipado pelo `afterClosed()` do `MatDialogRef`.

Exemplo real (`ProdutoCard`):

```ts
readonly produto = input.required<Produto>();
readonly quantidadeNoCarrinho = input(0);
readonly adicionar = output<Produto>();
```

No catálogo, o pai escuta e delega ao store:

```html
<app-produto-card
  [produto]="produto"
  [quantidadeNoCarrinho]="quantidades()[produto.id] ?? 0"
  (adicionar)="adicionar($event)"
/>
```

## 4. Injeção de dependência

Todos os serviços usam `providedIn: 'root'` e a função `inject()`, sem construtores verbosos:

```ts
@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/pedidos`;
}
```

Benefícios:

- Tree-shaking: serviços não usados saem do bundle.
- Testes substituem dependências via `TestBed` sem módulos.
- Guards e interceptors funcionais usam `inject()` no contexto de execução.

### Interceptors

A ordem em `app.config.ts` é intencional:

```ts
provideHttpClient(
  withInterceptors([
    authInterceptor,      // 1. anexa Bearer token
    apiErrorInterceptor,  // 2. normaliza erros em ApiError
    loadingInterceptor,   // 3. liga/desliga barra global
    mockApiInterceptor,   // 4. responde localmente se useMockApi
  ]),
)
```

O mock fica por último: ele só é acionado quando a requisição chegou ao fim da cadeia e `environment.useMockApi` é `true`. Trocar para API real significa desligar o mock, sem tocar nos demais interceptors.

## 5. Estado com RxJS

### CartStore

Fonte de verdade única: um `BehaviorSubject<readonly ItemCarrinho[]>`. A UI nunca acessa o subject; consome streams derivados:

```
itensSubject ──▶ itens$        (distinctUntilChanged + shareReplay)
             ├─▶ resumo$       (map resumirCarrinho + distinctUntilChanged)
             └─▶ quantidadeItens$ ─▶ quantidadeItens (signal) / totalCentavos (signal)
```

- `shareReplay({ bufferSize: 1, refCount: true })` evita recomputar e mantém o último valor para novos assinantes.
- `distinctUntilChanged` com comparador reduz emissões quando o resumo não muda.
- O store expõe sinais (`quantidadeItens`, `totalCentavos`, `vazio`) para templates zoneless.
- `clamp` garante que a quantidade nunca ultrapasse o estoque.

### OrdersStore

Modelo de estado assíncrono previsível:

```
carregar(filtros) ─▶ requisicoes (Subject)
                         │
                         ▼
                     switchMap(PedidosService.listar)
                         │
        ┌────────────────┴────────────────┐
        ▼                                 ▼
  pedidosSubject                     erroSubject
  carregandoSubject (true/false via finalize)
```

- `switchMap` cancela a requisição anterior quando o usuário troca filtro rapidamente.
- `catchError` transforma falha em estado (`erro$`) sem quebrar o stream.
- `finalize` garante que `carregando$` volte a `false` mesmo em erro.
- `registrar`/`atualizar` fazem atualização otimista após criar ou mudar status de um pedido.
- `takeUntilDestroyed(this.destroyRef)` limpa a assinatura quando o store é destruído.

### AuthService

Combina `BehaviorSubject<Sessao | null>` com sinais derivados (`usuarioAtual`, `ehAdmin`). A sessão é persistida em `localStorage` e validada por assinatura/expiração simuladas.

## 6. Rotas, guards e lazy loading

```ts
{ path: '', pathMatch: 'full', redirectTo: 'catalogo' },
{ path: 'catalogo', loadChildren: () => import('./features/catalogo/catalogo.routes')... },
{ path: 'carrinho', loadChildren: ... },
{ path: 'checkout', canActivate: [authGuard, carrinhoGuard], loadChildren: ... },
{ path: 'pedidos', canActivate: [authGuard], loadChildren: ... },
{ path: 'dashboard', canActivate: [authGuard], loadChildren: ... },
{ path: 'admin', canActivate: [authGuard, adminGuard], loadChildren: ... },
{ path: 'login', loadComponent: ... },
{ path: '**', loadComponent: NaoEncontradoPage },
```

| Guard | Regra | Redirecionamento |
|---|---|---|
| `authGuard` | Exige sessão válida | `/login?returnUrl=...` |
| `adminGuard` | Exige papel `admin` | `/login` ou `/dashboard` |
| `carrinhoGuard` | Exige carrinho com itens | `/catalogo` |

Rota dinâmica: `pedidos/:id` é resolvida em `DetalhePedidoPage` com `withComponentInputBinding()` e `input()` para o parâmetro. Acesso a pedido de outro cliente retorna **404** (não 403), para não revelar a existência do recurso.

Lazy loading acontece em dois níveis: `loadChildren` para a feature e `loadComponent` para a página. Login e 404 também são carregados sob demanda.

## 7. Material e responsividade

- Tema Material aplicado em `styles.scss` com paleta violeta (primary) e laranja (accent).
- Componentes usados: toolbar, sidenav, cards, tabs, form fields, radio, checkbox, badge, menu, dialog, snackbar, progress bar e tooltip.
- `BreakpointObserver` observa `(max-width: 959px)`:
  - Desktop: sidenav `mode="side"` sempre aberto.
  - Mobile: sidenav `mode="over"` com backdrop, controlado por `menuAberto`.
- Grades do catálogo, dashboard e checkout usam `grid` com `auto-fill`/`minmax` e colapsam para uma coluna.
- Estados visuais dinâmicos usam `[class]`/`[class.x]` derivados de domínio (status, nível de estoque, categoria), não `ngClass` com lógica espalhada no template.

## 8. Fluxos principais

### Adicionar ao carrinho

1. `ProdutoCard` emite `(adicionar)`.
2. `CatalogoPage` chama `cart.adicionar(produto)`.
3. `CartStore` valida estoque e publica novo array.
4. `quantidadeItens$`/`resumo$` recalculam; badge e resumo atualizam.

### Checkout

1. Formulário reativo com `FormBuilder.nonNullable` e validadores.
2. `combineLatest([cart.resumo$, pagamento$])` calcula totais em tempo real.
3. Submit valida, monta `NovoPedido` e chama `PedidosService.criar`.
4. Sucesso: limpa carrinho, registra no `OrdersStore`, notifica e navega para `/pedidos/:id`.
5. Erro: `mensagemDeErro` converte `ApiError` em texto e o snackbar exibe.

### Transição de status

1. `DetalhePedidoPage` calcula `proximosStatus(pedido.status)`.
2. Admin escolhe destino; cliente só pode cancelar com motivo.
3. `PedidosService.mudarStatus` → `PATCH /api/pedidos/:id/status`.
4. Mock valida transição, devolve estoque em cancelamento e grava histórico.
5. Página atualiza pedido e `OrdersStore.atualizar`.

## 9. Por que essa arquitetura

- **Domínio puro** reduz duplicação e torna as regras testáveis isoladamente.
- **Feature-based** mantém cada tela coesa e permite lazy loading natural.
- **Stores com RxJS** dão fluxo previsível e composição de streams sem introduzir uma biblioteca de estado externa.
- **Signals para UI local** evitam over-engineering: dados derivados simples não precisam de store.
- **Interceptors** centralizam concerns transversais (token, erro, loading, mock) e deixam serviços focados no contrato.
