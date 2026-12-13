import { Repositorio } from "./repositorio.js";
import { FormaPagamento, } from "./tipos.js";
import { assertNever, validarPedido } from "./validacao.js";
/** Regras de negócio dos pedidos. */
export class SistemaPedidos {
    /** Membros estáticos: regras iguais para qualquer instância. */
    static DESCONTO_PIX = 0.05; // 5% no Pix
    static TRANSICOES = {
        pendente: ["pago", "cancelado"],
        pago: ["enviado", "cancelado"],
        enviado: ["entregue"],
        entregue: [],
        cancelado: [],
    };
    #proximoId = 1;
    produtos = new Repositorio();
    pedidos = new Repositorio();
    /** Rest parameter: cadastra quantos produtos forem passados. */
    cadastrarProdutos(...produtos) {
        produtos.forEach((p) => this.produtos.salvar(p));
    }
    estoque(produtoId) {
        const r = this.produtos.buscar(produtoId);
        return r.ok ? r.valor.estoque : undefined;
    }
    /** Cria um pedido: valida a entrada, confere estoque e só então baixa o estoque. */
    criarPedido(entrada) {
        const dados = validarPedido(entrada);
        if (typeof dados === "string")
            return { ok: false, erro: dados };
        // 1º passo: confere tudo antes de alterar qualquer coisa
        const itens = [];
        for (const [produtoId, quantidade] of dados.linhas) {
            const busca = this.produtos.buscar(produtoId);
            if (!busca.ok)
                return busca;
            const produto = busca.valor;
            if (produto.estoque < quantidade)
                return { ok: false, erro: `Estoque insuficiente para ${produto.nome}` };
            itens.push({ produtoId, nome: produto.nome, precoUnitario: produto.preco, quantidade });
        }
        // 2º passo: baixa o estoque
        for (const item of itens) {
            const busca = this.produtos.buscar(item.produtoId);
            if (busca.ok)
                this.produtos.salvar({ ...busca.valor, estoque: busca.valor.estoque - item.quantidade });
        }
        const pedido = {
            id: this.#proximoId++,
            cliente: dados.cliente,
            pagamento: dados.pagamento,
            itens,
            status: "pendente",
        };
        return { ok: true, valor: this.pedidos.salvar(pedido) };
    }
    /** Muda o status respeitando o fluxo permitido. Cancelar devolve o estoque. */
    mudarStatus(pedidoId, mudanca) {
        const busca = this.pedidos.buscar(pedidoId);
        if (!busca.ok)
            return busca;
        const pedido = busca.valor;
        if (!SistemaPedidos.TRANSICOES[pedido.status].includes(mudanca.para))
            return { ok: false, erro: `Não é possível ir de "${pedido.status}" para "${mudanca.para}"` };
        const atualizado = { ...pedido, status: mudanca.para };
        if (mudanca.para === "cancelado") {
            atualizado.motivoCancelamento = mudanca.motivo; // o tipo garante que motivo existe aqui
            this.devolverEstoque(pedido.itens);
        }
        return { ok: true, valor: this.pedidos.salvar(atualizado) };
    }
    /** Calcula subtotal, desconto e total. */
    calcularTotais(pedido) {
        const subtotal = pedido.itens.reduce((soma, i) => soma + i.precoUnitario * i.quantidade, 0);
        const desconto = pedido.pagamento === FormaPagamento.Pix ? Math.round(subtotal * SistemaPedidos.DESCONTO_PIX) : 0;
        return { ...pedido, subtotal, desconto, total: subtotal - desconto };
    }
    pedidosDoCliente(cliente) {
        return this.pedidos.filtrarPor("cliente", cliente);
    }
    pedidosPorStatus(status) {
        return this.pedidos.filtrarPor("status", status);
    }
    devolverEstoque(itens) {
        for (const item of itens) {
            const busca = this.produtos.buscar(item.produtoId);
            if (busca.ok)
                this.produtos.salvar({ ...busca.valor, estoque: busca.valor.estoque + item.quantidade });
        }
    }
    /** Exaustividade: se um novo status for criado, este switch deixa de compilar. */
    static descreverStatus(status) {
        switch (status) {
            case "pendente":
                return "Aguardando pagamento";
            case "pago":
                return "Pagamento confirmado";
            case "enviado":
                return "A caminho";
            case "entregue":
                return "Entregue ao cliente";
            case "cancelado":
                return "Cancelado";
            default:
                return assertNever(status);
        }
    }
}
/** Formata centavos como reais. */
export const formatarPreco = (centavos) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
//# sourceMappingURL=pedidos.js.map