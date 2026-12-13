import { FormaPagamento, STATUS_PEDIDO } from "./tipos.js";
/** Garante, em compilação, que todos os casos de uma união foram tratados. */
export function assertNever(valor) {
    throw new Error(`Caso não tratado: ${String(valor)}`);
}
export function ehFormaPagamento(valor) {
    return Object.values(FormaPagamento).includes(valor);
}
export function ehStatus(valor) {
    return STATUS_PEDIDO.includes(valor);
}
function ehInteiroPositivo(valor) {
    return typeof valor === "number" && Number.isInteger(valor) && valor > 0;
}
/**
 * Entrada externa (formulário, JSON, API) chega como `unknown`, não `any`:
 * o compilador obriga a checar cada campo antes de usar.
 */
export function validarPedido(entrada) {
    if (typeof entrada !== "object" || entrada === null)
        return "Pedido precisa ser um objeto";
    const { cliente, pagamento, linhas } = entrada;
    if (typeof cliente !== "string" || cliente.trim() === "")
        return "Cliente inválido";
    if (!ehFormaPagamento(pagamento))
        return "Forma de pagamento inválida";
    if (!Array.isArray(linhas) || linhas.length === 0)
        return "Pedido sem itens";
    const linhasValidas = [];
    for (const linha of linhas) {
        if (!Array.isArray(linha) || linha.length !== 2)
            return "Item deve ser [produtoId, quantidade]";
        const [produtoId, quantidade] = linha;
        if (!ehInteiroPositivo(produtoId) || !ehInteiroPositivo(quantidade))
            return "Id e quantidade devem ser inteiros positivos";
        linhasValidas.push([produtoId, quantidade]);
    }
    return { cliente: cliente.trim(), pagamento, linhas: linhasValidas };
}
//# sourceMappingURL=validacao.js.map