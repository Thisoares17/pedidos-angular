import { FormaPagamento, STATUS_PEDIDO, type LinhaPedido, type StatusPedido } from "./tipos.js";

/** Garante, em compilação, que todos os casos de uma união foram tratados. */
export function assertNever(valor: never): never {
  throw new Error(`Caso não tratado: ${String(valor)}`);
}

export function ehFormaPagamento(valor: unknown): valor is FormaPagamento {
  return Object.values(FormaPagamento).includes(valor as FormaPagamento);
}

export function ehStatus(valor: unknown): valor is StatusPedido {
  return STATUS_PEDIDO.includes(valor as StatusPedido);
}

function ehInteiroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0;
}

/** Dados de um pedido já validados, prontos para a regra de negócio. */
export interface DadosPedido {
  cliente: string;
  pagamento: FormaPagamento;
  linhas: LinhaPedido[];
}

/**
 * Entrada externa (formulário, JSON, API) chega como `unknown`, não `any`:
 * o compilador obriga a checar cada campo antes de usar.
 */
export function validarPedido(entrada: unknown): DadosPedido | string {
  if (typeof entrada !== "object" || entrada === null) return "Pedido precisa ser um objeto";

  const { cliente, pagamento, linhas } = entrada as Record<string, unknown>;

  if (typeof cliente !== "string" || cliente.trim() === "") return "Cliente inválido";
  if (!ehFormaPagamento(pagamento)) return "Forma de pagamento inválida";
  if (!Array.isArray(linhas) || linhas.length === 0) return "Pedido sem itens";

  const linhasValidas: LinhaPedido[] = [];
  for (const linha of linhas) {
    if (!Array.isArray(linha) || linha.length !== 2) return "Item deve ser [produtoId, quantidade]";
    const [produtoId, quantidade] = linha as unknown[];
    if (!ehInteiroPositivo(produtoId) || !ehInteiroPositivo(quantidade))
      return "Id e quantidade devem ser inteiros positivos";
    linhasValidas.push([produtoId, quantidade]);
  }

  return { cliente: cliente.trim(), pagamento, linhas: linhasValidas };
}
