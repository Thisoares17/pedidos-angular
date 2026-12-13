# Testes

## 1. Estratégia

A suíte combina três níveis:

| Nível | O que valida | Como |
|---|---|---|
| **Unidade de domínio** | Regras puras de totais, frete, desconto, status, métricas e formatadores | Funções chamadas diretamente, sem Angular |
| **Serviços e estado** | Stores, autenticação, sessão, guards e normalização de erro | `TestBed` com dependências controladas |
| **Integração da API simulada** | Contrato HTTP completo: login, CRUD, autorização, validação, estoque e transições | `HttpClient` real + `apiErrorInterceptor` + `mockApiInterceptor` |
| **Componentes** | Renderização, inputs/outputs, classes dinâmicas e fluxos de tela | `TestBed` + jsdom |

A escolha de testar o **interceptor como integração** é deliberada: ele concentra as regras que normalmente pertenceriam ao servidor. Testá-lo pelo `HttpClient` garante que contrato, status HTTP e corpo de erro continuam coerentes.

## 2. Ferramentas

- **Vitest 5** como runner (configuração do `@angular/build:unit-test`).
- **jsdom** como ambiente de DOM.
- **TestBed** para injeção de dependências e componentes.
- `src/test-setup.ts` registrado em `angular.json` com polyfills de `matchMedia`, `scrollIntoView` e `ResizeObserver`.
- Testes da API forçam `mockLatencyMs = 0` em `beforeAll` e restauram em `afterAll`; cada teste limpa `localStorage` e chama `resetMockDb()`.

## 3. Como executar

```bash
npm test                    # modo watch
npm run test:ci             # execução única (CI)
npx ng test --watch=false   # equivalente via CLI
```

No PowerShell com ExecutionPolicy restritiva:

```powershell
cmd /c "npm test -- --watch=false"
```

## 4. Resultado atual

```
Test Files  15 passed (15)
     Tests  101 passed (101)
  Duration  ~8s
```

## 5. Suítes

| Arquivo | Testes | Cobertura principal |
|---|---:|---|
| `core/domain/pedido.domain.spec.ts` | 12 | Frete fixo, frete grátis no limite, carrinho vazio, 5% Pix, demais pagamentos, subtotal, totais completos, transições, próximos status, disponibilidade, descrições, metadados |
| `core/mock/mock-api.interceptor.spec.ts` | 22 | Login, credenciais inválidas, validação de corpo, seed, filtros, autorização admin, CRUD de produto, 404, autenticação, listagem/filtro de pedidos, criação com baixa de estoque, estoque insuficiente, validação de entrega, cancelamento com devolução, motivo mínimo, bloqueio de cliente, transições admin, reset restrito, rota desconhecida |
| `core/state/cart.store.spec.ts` | 10 | Estado inicial, adição, incremento, limite de estoque, recusa de esgotado/inválido, alteração, remoção por quantidade zero, remoção por id, limpeza, operações sobre item ausente |
| `core/auth/auth.service.spec.ts` | 8 | Sessão inicial, login + persistência + sinais, perfil cliente, restauração, expiração, conteúdo inválido, logout, invalidação em memória |
| `core/guards/app.guards.spec.ts` | 7 | `authGuard`, `adminGuard` (visitante, admin, cliente) e `carrinhoGuard` (com/sem itens) |
| `core/domain/dashboard.domain.spec.ts` | 6 | Períodos `todos`/30/90 dias, estado vazio, faturamento/ticket/distribuição, recorte por período |
| `core/domain/carrinho.domain.spec.ts` | 5 | Resumo vazio, subtotal + frete, frete grátis, progresso limitado a 100%, desconto Pix fora do resumo |
| `core/utils/formatadores.util.spec.ts` | 5 | Iniciais, normalização sem acento, `clamp`, dígitos, data pt-BR |
| `core/state/orders.store.spec.ts` | 5 | Carregamento com filtros, erro, recarregar último filtro, registrar/atualizar/limpar, total derivado |
| `features/checkout/checkout.page.spec.ts` | 5 | Pré-preenchimento, total Pix reativo, criação + limpeza + navegação, formulário inválido, carrinho vazio |
| `features/auth/login.page.spec.ts` | 5 | Credenciais demo, seleção de conta, login + navegação, formulário inválido, erro normalizado |
| `shared/components/produto-card/produto-card.component.spec.ts` | 5 | Dados e preço, emissão de output, quantidade no carrinho, esgotado, estoque baixo |
| `shared/pipes/brl.pipe.spec.ts` | 3 | Formatação BRL, zero/null/undefined, milhar |
| `shared/components/status-badge/status-badge.component.spec.ts` | 2 | Rótulo/ícone/classe e todas as variantes |
| `app.spec.ts` | 1 | Renderização do shell |
| **Total** | **101** | |

## 6. O que está garantido

- Cálculo de dinheiro com inteiros e arredondamento do Pix.
- Limite de frete grátis exatamente em R$ 200.
- Estoque nunca negativo e nunca ultrapassado no carrinho.
- Criação de pedido é atômica: confere tudo antes de baixar estoque.
- Cancelamento devolve estoque e exige motivo.
- Transições de status respeitam a tabela e o papel do usuário.
- Cliente não acessa pedido de outro (404) nem cria/edita produto (403).
- Sessão expirada é descartada e persiste apenas quando válida.
- Guards redirecionam com `returnUrl` e mensagens coerentes.
- Fluxo de checkout: formulário válido cria, limpa carrinho, registra no store e navega.
- Estados visuais (status, estoque) refletem os dados.

## 7. Lacunas conhecidas

| Lacuna | Impacto | Próximo passo |
|---|---|---|
| Sem testes e2e | Fluxos completos no navegador não são exercitados | Playwright cobrindo login → compra → status |
| Sem teste de `admin.page` | Criação/edição de produto é coberta apenas pela API | Teste de componente com formulário e diálogo |
| Sem teste de `lista-pedidos`/`detalhe-pedido` | Timeline e transições de UI não têm teste dedicado | `TestBed` com store mockado |
| Sem teste de `dashboard.page` | Métricas são testadas no domínio, não na tela | Teste de renderização e período |
| Sem cobertura de acessibilidade | `aria-label`, foco e contraste não são verificados | `axe-core` + testes de teclado |
| Sem teste de responsividade real | `BreakpointObserver` é stubado no jsdom | Teste visual/e2e com viewports |
| Sem mutation testing | Qualidade dos testes não é medida além da cobertura | Stryker (opcional) |

## 8. Boas práticas adotadas nos testes

- Cada teste limpa o estado (`localStorage.clear()` + `resetMockDb()`), evitando dependência de ordem.
- Latência do mock é zerada apenas nos testes de API e restaurada depois.
- Testes de componente usam seletores e eventos reais do DOM (`click`, `input`).
- Erros são verificados pelo tipo `ApiError` e pela mensagem, não por texto solto.
- Datas relativas são construídas a partir de `Date.now()` para não envelhecer.
- Assinaturas são sempre finalizadas com `firstValueFrom` ou `takeUntilDestroyed`, sem vazamentos.
