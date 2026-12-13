# Uso de Inteligência Artificial

Este documento registra como a IA foi usada no desenvolvimento da aplicação, o que foi aceito, o que foi rejeitado e — principalmente — os erros reais encontrados e a análise crítica sobre eles. O objetivo não é justificar o uso da ferramenta, mas demonstrar que as sugestões foram verificadas.

> **Nota de honestidade:** a IA acelerou a geração de código e documentação, mas não substituiu a validação. Todas as decisões abaixo foram confrontadas com build, testes automatizados e leitura do código. Onde a sugestão era arriscada, ela foi alterada ou descartada.

## 1. Registro

| Item | Valor |
|---|---|
| Ferramenta | Agente de IA em OpenCode |
| Modelo | Big Pickle (provedor OpenCode) |
| Período | Dezembro de 2026 |
| Escopo | Estrutura Angular, domínio, mock API, stores, testes e documentação |
| Forma de uso | Prompts incrementais com o enunciado, revisão de código e correção de erros de build/teste |

O trabalho partiu de um módulo TypeScript de regras de negócio já existente (preservado em `legado/typescript-cli`) e evoluiu para uma aplicação Angular completa.

## 2. Prompts representativos

1. **Estrutura inicial:** “Criar uma aplicação Angular com Angular CLI, organizar em componentes, usar data binding e diretivas, services/DI, formulários reativos com HttpClient, RxJS, rotas com guards e lazy loading, Angular Material responsivo e testes.”
2. **Domínio:** “Reaproveitar as regras do módulo TypeScript: centavos, 5% no Pix, frete grátis acima de R$ 200, transições pendente → pago → enviado → entregue e cancelamento com motivo.”
3. **Backend:** “Como não há servidor, simular a API REST com interceptor e localStorage, mantendo um contrato que permita trocar por API real.”
4. **Correção:** “O build falhou com NG8011 / erro de tipo / budget. Explique a causa e corrija sem mascarar o problema.”
5. **Testes:** “Criar testes de domínio, stores, guards e integração da API simulada com Vitest.”
6. **Documentação:** “Documentar arquitetura, backend, decisões, testes e uso de IA, incluindo erros encontrados e análise crítica.”

## 3. Sugestões aceitas (e por quê)

| Sugestão | Motivo da aceitação |
|---|---|
| Angular standalone + zoneless | Menos boilerplate, alinhado ao Angular atual, combina com signals e lazy loading |
| Organização feature-based | Cada tela coesa, com rotas próprias e carregamento sob demanda |
| Domínio puro separado da UI | Regras testáveis sem `TestBed`; uma única fonte para UI, store e mock |
| Mock API por interceptor | Permite rodar sem infraestrutura mantendo `HttpClient`, erros e contratos reais |
| Stores com `BehaviorSubject` | Fluxo previsível, composição com RxJS e cancelamento com `switchMap` |
| Signals para UI local | Simplicidade para estado síncrono, sem introduzir store onde não precisa |
| Guards funcionais | Menos classes, `inject()` direto e testáveis |
| `strict` + `strictTemplates` | Erros de template e `null` aparecem em compilação, não em runtime |
| Testes de integração do mock | Documentam o contrato HTTP e as regras de autorização/estoque |

## 4. Sugestões rejeitadas ou ajustadas

| Sugestão | Decisão | Justificativa |
|---|---|---|
| NgRx para estado | Rejeitada | O domínio é pequeno; actions/reducers/effects adicionariam cerimônia sem ganho proporcional |
| Biblioteca de validação (Zod) | Rejeitada | `ReactiveForms` + validadores locais cobrem o escopo; duplicaria o contrato |
| Servidor Node/Express fake | Rejeitada | Aumentaria a infraestrutura; o interceptor já exercita a cadeia HTTP |
| `@angular/animations` | Rejeitada | Material 22 não exige o pacote para os componentes usados; dependência sem uso real |
| Guardar senha/token “com hash” no cliente | Rejeitada | Hash no cliente não é segurança; o correto é remover credenciais do bundle em produção |
| Persistir o carrinho automaticamente | Adiada | Estado em memória é mais simples e previsível para a demonstração; documentado como limitação |
| `any` para destravar o build | Rejeitada | Mascararia erros de tipo; os `unknown` foram estreitados com type guards |
| Aumentar budgets sem analisar | Ajustada | O aumento foi justificado pelo tamanho real de Material + Angular e acompanhado de lazy loading |

## 5. Erros reais encontrados e corrigidos

Os itens abaixo aconteceram durante o desenvolvimento, não são exemplos hipotéticos.

### 5.1 Import duplicado no `AppShell`

- **Sintoma:** erro de compilação por símbolo repetido.
- **Causa:** o mesmo módulo foi importado duas vezes ao montar o array `imports`.
- **Correção:** remoção da duplicata.
- **Lição:** arrays de `imports` de standalone são sensíveis a duplicação e ficam grandes; revisar o bloco após edits incrementais.

### 5.2 `takeUntilDestroyed()` fora do contexto de injeção

- **Sintoma:** erro em runtime ao abrir a página.
- **Causa:** `takeUntilDestroyed()` sem argumento só funciona em contexto de injeção (construtor/campo). Foi usado dentro de um método.
- **Correção:** injetar `DestroyRef` e usar `takeUntilDestroyed(this.destroyRef)`.
- **Lição:** a assinatura “conveniente” tem uma restrição de contexto que a IA nem sempre destaca. Esse foi um dos erros mais instrutivos.

### 5.3 `[class]` sobrescrevendo classes estáticas

- **Sintoma:** estilos Base desapareciam em dashboard/detalhe.
- **Causa:** `[class]="'x ' + y"` substitui a classe estática do elemento em vez de somar.
- **Correção:** usar `[class.x]="condicao"` ou compor a string incluindo todas as classes necessárias.
- **Lição:** binding de classe é diferente de `ngClass`; a IA gerou uma forma que funciona visualmente só no caso feliz.

### 5.4 Componentes compartilhados não importados

- **Sintoma:** `NG8001` — elemento desconhecido (`app-status-badge`, `app-resumo-valores`).
- **Causa:** componente standalone exige import explícito no array `imports` de quem o usa.
- **Correção:** inclusão dos imports corretos nas páginas.
- **Lição:** standalone troca a “mágica” dos módulos por imports explícitos; o compilador ajuda, mas é preciso ler o erro.

### 5.5 `req.body` tipado como `unknown`

- **Sintoma:** erros de TypeScript ao acessar propriedades no mock.
- **Causa:** `HttpRequest.body` é `unknown`; acessar `req.body.email` diretamente não é seguro.
- **Correção:** type guard `objeto()` e narrowing antes do acesso.
- **Lição:** a IA inicialmente “resolveu” com asserção; a versão final troca por checagem real, que também valida a entrada em runtime.

### 5.6 NG8011 em botões Material

- **Sintoma:** erro de projeção de conteúdo em botões com ícone.
- **Causa:** ordem/estrutura de conteúdo incompatível com a projeção esperada pelo botão Material.
- **Correção:** reorganização do ícone e do texto dentro do botão.
- **Lição:** componentes Material têm contratos de projeção; nem todo HTML válido é aceito.

### 5.7 Budget de produção estourado

- **Sintoma:** build de produção falhava por tamanho do bundle inicial.
- **Causa:** Angular + Material ultrapassam o limite padrão de 500 kB.
- **Correção:** budgets ajustados para 700 kB/1.2 MB e 6 kB/10 kB por componente, **depois** de confirmar que o lazy loading estava separando as features.
- **Lição:** aumentar o limite sem entender o chunk seria esconder o problema. O build mostra os chunks; a análise precedeu o ajuste.

### 5.8 Polyfills ausentes no jsdom

- **Sintoma:** testes de componentes quebravam em `matchMedia`, `scrollIntoView` ou `ResizeObserver`.
- **Causa:** jsdom não implementa APIs de layout do navegador usadas por Material/CDK.
- **Correção:** `src/test-setup.ts` com stubs mínimos, registrado em `angular.json`.
- **Lição:** teste de componente não é só `TestBed`; o ambiente precisa simular o navegador.

### 5.9 `provideNoopAnimations` desnecessário

- **Sintoma:** tentativa de usar `provideNoopAnimations` sem o pacote `@angular/animations`.
- **Causa:** premissa herdada de versões anteriores do Angular.
- **Correção:** remoção; Angular/Material 22 usados não exigem o provider.
- **Lição:** não copiar receita antiga sem conferir a versão.

### 5.10 `OrdersStore` não carrega sozinho

- **Sintoma:** dashboard/pedidos vazios até navegar.
- **Causa:** o store não dispara `carregar()` no construtor por design.
- **Correção:** cada página chama `carregar()` no `ngOnInit`/construtor.
- **Lição:** estado global não deve assumir quando carregar; o fluxo fica explícito na página.

## 6. Análise crítica

### O que a IA fez bem

- Propôs uma arquitetura coerente e explicável, com separação de domínio e infraestrutura.
- Gerou a maior parte do código repetitivo (componentes, templates, testes) com qualidade consistente.
- Ajudou a identificar a causa de erros de compilação quando o texto do erro foi fornecido.
- Manteve o domínio original sem reescrever regras já validadas.

### Onde a IA foi superficial ou arriscada

1. **Segurança “de fachada.”** A primeira versão do mock tinha autorização apenas no cliente e um token sem assinatura. Isso é aceitável para demonstração, mas seria perigoso se apresentado como solução real. A documentação passou a declarar explicitamente que o mock não é limite de segurança.
2. **Asserções de tipo.** Em alguns pontos a IA preferiu `as` para calar o compilador. A versão final usa type guards (`objeto`, `texto`, `inteiro`) porque elas também validam a entrada em runtime.
3. **Receitas desatualizadas.** `provideNoopAnimations` e limites de budget padrão foram sugeridos por hábito, não por análise da versão 22.
4. **Detalhes de contexto de API.** `takeUntilDestroyed()` e `[class]` mostram que a IA conhece a API, mas nem sempre lembra as restrições de uso. Esses erros só apareceram em build/teste.
5. **Otimização prematura ausente.** A IA não sugeriu `OnPush` nem auditoria de bundle; o build foi o instrumento que revelou o problema de tamanho.

### O que eu verifiquei antes de aceitar

- `npm run build` em produção, com lazy chunks e budgets.
- `npm test -- --watch=false` — 15 arquivos, 101 testes.
- Leitura dos pontos críticos: autenticação, autorização do mock, cálculo de totais e transições.
- Busca por `any` e por asserções inseguras.
- Consistência entre contrato documentado e serviços HTTP.

### Conclusão

A IA foi útil como acelerador e como “segundo par de olhos”, mas produziu erros que exigiram entendimento real para corrigir. O maior risco não foi código errado — foi código que **compila e parece certo**, mas esconde uma restrição de API, uma classe sobrescrita ou uma falsa sensação de segurança. A postura adotada foi: aceitar a estrutura, questionar a segurança, testar o comportamento e documentar os riscos em vez de escondê-los.
