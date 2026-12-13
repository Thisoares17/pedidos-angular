# Sistema de Pedidos em TypeScript

Módulo isolado que modela um sistema de pedidos simples: produtos com estoque, criação de pedidos, cálculo de totais com desconto no Pix e um fluxo controlado de status. Não há interface visual; o foco é a modelagem de tipos e as regras de negócio.

## Como rodar

```bash
npm install        # instala typescript e @types/node
npm run typecheck  # só verifica os tipos
npm run dev        # compila e executa a demonstração com source maps
```

## Estrutura

```
pedidos-ts/
├── src/
│   ├── tipos.ts        # enums, interfaces, uniões, tupla, interseção e tipos avançados
│   ├── validacao.ts    # validação de entrada `unknown`, type guards e assertNever
│   ├── repositorio.ts  # repositório genérico Repositorio<T>
│   ├── pedidos.ts      # classe SistemaPedidos com as regras de negócio
│   └── index.ts        # demonstração de uso
├── legado/
│   └── pedidos.js      # versão em JavaScript antes da migração
├── tsconfig.json
└── package.json
```

## Regras de negócio

1. Um pedido só é criado se todos os produtos existirem e houver estoque para todos os itens. O estoque só é alterado depois de tudo ser conferido.
2. O preço do item é copiado para o pedido no momento da compra, para que mudanças futuras no produto não alterem pedidos antigos.
3. Pagamento via Pix tem 5% de desconto.
4. O status segue um fluxo fixo: `pendente → pago → enviado → entregue`. Cancelar só é possível a partir de `pendente` ou `pago`.
5. Cancelar exige um motivo e devolve os itens ao estoque.
6. Valores em dinheiro são guardados em centavos (inteiros).

## Onde cada requisito aparece

| Requisito | Onde |
|---|---|
| Primitivos, uniões e literais | `StatusPedido` em `tipos.ts` |
| Inferência de tipos | `index.ts` (`criado`, totais desestruturados) e retornos de métodos |
| Interfaces | `Entidade`, `Produto`, `ItemPedido`, `Pedido` |
| Interseção | `PedidoComTotais = Pedido & {...}` |
| Tuplas | `LinhaPedido = [produtoId, quantidade]` |
| Spread / rest | `cadastrarProdutos(...produtos)`, `{ ...pedido, status }`, `[...valores]` |
| Classes, visibilidade, estáticos | `SistemaPedidos` (`private`, `#proximoId`, `static TRANSICOES`, `static DESCONTO_PIX`) |
| `unknown` em vez de `any` | `criarPedido(entrada: unknown)` e `validarPedido` |
| `keyof` e `typeof` | `filtrarPor<K extends keyof T>`, `CampoFiltro`, `(typeof STATUS_PEDIDO)[number]` |
| Asserções de tipo | `entrada as Record<string, unknown>` em `validacao.ts`, sempre após uma checagem |
| Generics | `Repositorio<T extends Entidade>`, `Resultado<T>` |
| Mapped types | `Transicoes = { [S in StatusPedido]: ... }` |
| Tipos condicionais | `MudancaStatus<S>`: cancelamento exige `motivo` |
| Exaustividade | `descreverStatus` com `assertNever` |
| Enum | `FormaPagamento` |
| ECMAScript moderno | campos privados `#`, `as const`, desestruturação, `Map`, ES2022 |
| Source maps | `"sourceMap": true` + `node --enable-source-maps` |
| Tipagem externa | `@types/node` em `devDependencies` |

## Configuração do ambiente (`tsconfig.json`)

| Opção | Por quê |
|---|---|
| `target: ES2022` | O Node 22 executa ES2022 nativamente, então não é preciso transpilar para versões antigas. |
| `module: NodeNext` | Usa ES Modules como o Node espera. Por isso os imports terminam em `.js`. |
| `strict: true` | Ativa todas as verificações principais, incluindo `strictNullChecks` e `noImplicitAny`. |
| `noUncheckedIndexedAccess` | Acesso por índice passa a ser `T \| undefined`, o que evita erros com listas vazias. |
| `exactOptionalPropertyTypes` | Impede atribuir `undefined` explicitamente a um campo opcional. |
| `noImplicitReturns`, `noFallthroughCasesInSwitch` | Evita funções que esquecem de retornar e `case` sem `return`. |
| `sourceMap: true` | Erros em runtime apontam para a linha do `.ts`, não do `.js` gerado. |

## Decisões técnicas

- **`Resultado<T>` em vez de exceções.** Erros de regra de negócio (sem estoque, status inválido) são esperados, não excepcionais. Retornar `{ ok, erro }` obriga quem chama a tratar os dois casos, e o compilador avisa se não tratar.
- **Enum para pagamento, união de literais para status.** O enum dá um nome legível (`FormaPagamento.Pix`). O status precisa existir também como lista em runtime (para validar entrada), então ele é derivado de um array `as const`, e assim a lista e o tipo nunca ficam diferentes.
- **Tabela de transições em vez de vários `if`.** As regras de fluxo ficam em um só lugar (`TRANSICOES`), e o mapped type obriga a definir uma regra para cada status.
- **Tipo condicional só onde há regra real.** `MudancaStatus` existe porque cancelar realmente exige motivo. Isso move uma regra de negócio para o compilador.
- **Centavos como inteiros.** `0.1 + 0.2 !== 0.3` em JavaScript. Com inteiros, as contas de dinheiro são exatas.

## Evolução: de JavaScript para TypeScript

O arquivo `legado/pedidos.js` é a versão inicial. Problemas encontrados e como a versão TypeScript resolve:

| Problema no JS | Consequência | Solução no TS |
|---|---|---|
| `preco: "150.00"` (texto) | Conta funciona por coerção, por acaso | `preco: number` em centavos |
| Estoque baixado sem conferência | Estoque negativo | Conferência antes de alterar, retorno `Resultado` |
| `produtos.find(...)` sem checar | `TypeError` com id inexistente | `buscar` retorna `Resultado<T>`, obrigando a checar |
| `mudarStatus(id, "entrege")` | Erro de digitação aceito | `StatusPedido` só aceita os 5 valores |
| Qualquer ordem de status | Pedido "entregue" sem pagar | Tabela `TRANSICOES` |
| `==` em vez de `===` | Comparações com coerção | `===` e tipos iguais nos dois lados |
| `var` e estado global | Difícil de testar e reutilizar | Classe com estado privado |

Linhas no fim de `src/index.ts` mostram chamadas que **não compilam** (cancelar sem motivo, status inexistente). Elas foram testadas e geram os erros TS2345 e TS2322.

## Uso de Inteligência Artificial

> **Atenção, Thiago:** esta seção precisa ser revisada e completada por você. O enunciado exige que a avaliação crítica e as justificativas sejam suas. Abaixo estão o registro do que a IA fez e pontos que eu, como IA, identifiquei para você analisar. Concorde, discorde ou ajuste com suas próprias palavras.

### Registro

- **Ferramenta:** Claude (Anthropic), modelo Claude Opus 5.5, em 26/10/2026.
- **Uso:** sugestão da estrutura do módulo, modelagem de tipos, código inicial, `tsconfig.json` e rascunho desta documentação.
- **Prompt inicial:** enunciado completo do projeto, pedindo algo simples no domínio de sistema de pedidos.

### Pontos para a sua análise crítica

1. **Mudança de domínio.** A primeira versão gerada era um catálogo de produtos e foi descartada quando escolhi sistema de pedidos.
2. **Uma asserção insegura foi removida.** Uma versão anterior do repositório tinha `{ ...atual, ...mudancas } as T`. Isso esconde erros: o compilador para de verificar se o objeto é mesmo um `T`. A versão final não precisa dessa asserção.
3. **Asserções que ficaram.** `entrada as Record<string, unknown>` e `linha as unknown[]` em `validacao.ts`. Elas aparecem depois de checar `typeof` e `Array.isArray`, e convertem para tipos que ainda exigem validação. Avalie se concorda que são seguras.
4. **`cadastrarProdutos` confia na entrada.** Diferente de `criarPedido`, ele aceita `Produto` já tipado e não valida preço ou estoque negativos. Decida se isso é aceitável para o escopo ou se deve ganhar validação.
5. **Complexidade evitada.** Não foram usadas bibliotecas de validação (como Zod) nem padrões como injeção de dependência, por serem desnecessários para o tamanho do módulo.
6. **Sem `any` no código.** Confira com uma busca no projeto.
7. **Versão do TypeScript.** O código foi verificado aqui com TypeScript 7. O `package.json` pede `^5.6.0`. Rode `npm run typecheck` na sua máquina para confirmar.

### Avaliação do aluno

_(Escreva aqui: o que você aceitou, o que mudou e por quê, o que aprendeu, erros de compilação que encontrou e como entendeu cada um.)_
