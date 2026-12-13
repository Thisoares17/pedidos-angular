# Decisões, trade-offs e análise crítica

Este documento registra as escolhas técnicas relevantes, o que foi ganho, o que foi perdido e os riscos assumidos. O objetivo é justificar decisões, não apenas listá-las.

## 1. Angular standalone + zoneless

**Decisão:** gerar o projeto com Angular 22 standalone e sem Zone.js.

**Por quê:** standalone reduz o custo mental de NgModules e combina com lazy loading por feature e componentes independentes. Zoneless exige que a reatividade venha de signals, `toSignal` ou eventos — o que combina com o uso de RxJS/signals no projeto e evita change detection global desnecessária.

**Trade-off:** qualquer atualização de template que não passe por signal, evento ou `markForCheck` não é detectada automaticamente. Por isso os stores expõem sinais (`quantidadeItens`, `usuarioAtual`) e as páginas usam `toSignal` para streams.

## 2. RxJS para estado compartilhado, signals para UI local

**Decisão:** `CartStore`, `OrdersStore` e `AuthService` usam `BehaviorSubject` + streams derivados. Sinais são usados para valores derivados simples e para templates.

**Por quê:** streams modelam bem operações assíncronas (cancelamento com `switchMap`, estados de carregamento/erro, composição com `combineLatest`). Signals são mais simples para estado síncrono de tela.

**Trade-off:** convivem dois modelos mentais. A regra adotada evita confusão: **estado de domínio compartilhado = RxJS; estado de apresentação = signal**. Não foi adotada uma biblioteca externa (NgRx, Elf) porque o tamanho do domínio não justifica o custo.

## 3. Backend simulado por interceptor

**Decisão:** implementar a API REST inteira em `mockApiInterceptor`, com dados em `localStorage`.

**Por quê:** a avaliação precisa rodar sem infraestrutura, mas o código deve exercitar `HttpClient`, interceptors, códigos de erro e contratos reais. O mock permite trocar para uma API real mudando uma flag.

**Trade-off:** o mock não representa concorrência, latência real, autenticação verdadeira nem persistência confiável. Ele é um artefato de demonstração e está documentado como tal. O custo é manter dois “backends” conceituais (mock e contrato esperado), mitigado por testes de integração do interceptor.

## 4. Domínio em TypeScript puro

**Decisão:** totais, frete, desconto, transições e métricas ficam em `core/domain`, sem Angular.

**Por quê:** regras de negócio são a parte mais crítica e a mais fácil de duplicar. Funções puras são testáveis sem `TestBed` e podem ser reutilizadas pela UI, pelos stores e pelo mock.

**Trade-off:** exige disciplina para não vazar lógica para templates/componentes. Em troca, mudanças de regra acontecem em um único lugar.

## 5. Dinheiro em centavos inteiros

**Decisão:** todos os valores monetários são inteiros em centavos; o pipe `BrlPipe` formata.

**Por quê:** ponto flutuante produz erros como `0.1 + 0.2 !== 0.3`. Inteiros eliminam arredondamentos em somas e descontos.

**Trade-off:** toda borda (formulário, API, exibição) precisa converter. O pipe centraliza a formatação e os testes cobrem os cálculos.

## 6. Validação em três níveis

**Decisão:** validação no formulário (UX), no domínio (regras) e no mock (contrato/servidor).

**Por quê:** validação de cliente melhora a experiência, mas não é confiável. O mock simula a validação que pertenceria ao servidor — inclusive checagem de estoque e autorização.

**Trade-off:** alguma duplicação de mensagens/regras. Foi aceita porque cada camada tem um propósito distinto; o domínio compartilha as regras de transição e totais.

## 7. Erros normalizados

**Decisão:** `apiErrorInterceptor` converte `HttpErrorResponse` em `ApiError`, e a UI usa `mensagemDeErro`.

**Por quê:** evita `any`, parsing repetido e mensagens inconsistentes. Erros de transporte passam a ter um tipo único com `status` e `message`.

**Trade-off:** perde-se acesso ao corpo bruto por padrão; quando necessário, o `ApiError` carrega a mensagem já extraída.

## 8. Guards e autorização no cliente

**Decisão:** `authGuard`, `adminGuard` e `carrinhoGuard` protegem rotas, e o mock repete a checagem de permissão.

**Por quê:** guards melhoram UX (redirecionam antes de renderizar). A checagem no mock demonstra que a autoridade real é o servidor.

**Trade-off:** guards não são segurança. Um usuário pode manipular o estado do cliente. A documentação de backend deixa isso explícito.

## 9. `404` em vez de `403` para recurso de outro dono

**Decisão:** ao acessar pedido de outro cliente, a API simulada responde `404`.

**Por quê:** `403` confirmaria que o pedido existe. `404` não vaza informação.

**Trade-off:** depuração fica levemente mais difícil, pois “não existe” e “não é seu” são indistinguíveis para o cliente.

## 10. Carrinho em memória

**Decisão:** o carrinho não é persistido entre recarregamentos.

**Por quê:** mantém o estado simples, previsível e sem migração de schema. Para uma demonstração, o custo de perder o carrinho ao recarregar é baixo.

**Trade-off:** piora a experiência em uso real. Uma evolução natural seria persistir com versionamento e validar estoque ao restaurar.

## 11. Sessão em `localStorage`

**Decisão:** persistir `{ token, usuario }` em `localStorage`, com validação de formato e expiração.

**Por quê:** mantém o usuário logado entre recarregamentos sem backend de sessão.

**Trade-off:** `localStorage` é acessível por XSS. Em produção, o correto é cookie `HttpOnly` + `Secure` + `SameSite`, ou memória com refresh token rotativo. O token demo é base64 sem assinatura real; isso é aceitável apenas porque não há segurança real em jogo.

## 12. Orçamentos de bundle

**Decisão:** ajustar budgets para 700 kB (warning) / 1.2 MB (error) no inicial e 6 kB/10 kB por componente.

**Por quê:** Material + Angular ultrapassam o padrão de 500 kB. O ajuste evita falsos positivos sem esconder crescimento: o erro em 1.2 MB ainda barra regressões grandes.

**Trade-off:** o limite é generoso. A mitigação real é o lazy loading por feature; o build separa os chunks e o inicial não carrega admin, dashboard etc.

## 13. Sem `@angular/animations`

**Decisão:** não instalar o pacote de animações e não usar `provideNoopAnimations` nos testes.

**Por quê:** Angular/Material 22 não exigem o pacote para os componentes usados; instalar dependência sem uso real adicionaria peso.

**Trade-off:** animações customizadas de transição ficam limitadas a CSS.

## 14. Performance: o que foi feito

- **Lazy loading** em dois níveis (`loadChildren` + `loadComponent`).
- **`shareReplay(1)`** nos streams derivados evita recomputação e mantém o último valor.
- **`distinctUntilChanged`** reduz emissões redundantes.
- **`switchMap`** cancela requisições obsoletas ao trocar filtros.
- **`track`** em todos os `@for` evita recriação desnecessária de DOM.
- **`toSignal`** converte streams em signals sem assinaturas manuais.
- **`takeUntilDestroyed`** evita vazamentos de memória.
- **Cálculos puros** de métricas são feitos uma vez por mudança de dados, não a cada ciclo.

## 15. Segurança: riscos aceitos conscientemente

| Risco | Por que existe | Como seria em produção |
|---|---|---|
| Credenciais no bundle | Contas demo para avaliação | Autenticação no servidor; nada de senha no cliente |
| Token forjável | Assinatura simulada | JWT assinado ou sessão opaca |
| Autorização no cliente | Mock didático | Policies no servidor |
| Dados em `localStorage` | Persistência simples | Banco de dados + API autenticada |
| Sem CSRF/rate limit | Não há servidor real | CSRF token, rate limiting, auditoria |
| XSS via conteúdo | Dados são locais e conhecidos | Sanitização, CSP, validação de entrada |

Esses riscos estão documentados em [`backend.md`](./backend.md) e não são apresentados como solução de segurança.

## 16. O que eu faria diferente em produção

1. Backend real com banco transacional e controle de concorrência de estoque.
2. Autenticação OIDC e autorização por policies no servidor.
3. Testes e2e (Playwright) cobrindo login → compra → acompanhamento.
4. Paginação e cache HTTP nas listagens.
5. Persistência versionada do carrinho.
6. Observabilidade (logs estruturados, métricas, tracing).
7. CSP e revisão de dependências no pipeline.
8. `OnPush` explícito nos componentes de apresentação, se o profiling indicar ganho.

## 17. Dívidas técnicas conhecidas

- Sem testes e2e.
- Sem `prettier` no CI (script existe, pipeline não).
- Mock e domínio compartilham tipos, mas não há geração de contrato (OpenAPI).
- Sem i18n; textos em português fixos no código.
- Sem tratamento de acessibilidade além de `aria-label` e foco padrão do Material.
